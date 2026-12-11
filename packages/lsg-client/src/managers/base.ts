import { action, compareStructural, makeObservable, observable } from 'mobx'
import { SofieClient } from '#lsg-client/client/index.js'
import { Base } from '#lsg-client/structures/base.js'
import type { Remove } from '#lsg-client/contracts/granularSource.js'

/** The manager above or below this one. Its entity type differs from this manager's, so it isn't typed here. */
type LinkedManager = BaseManager<Base<any>, any>

/** Where an entity's parent is: the manager that holds it, and its id. */
export type ParentRef = { manager: LinkedManager; id: string }

// The registry guarantees that an entity's ancestors are cached whenever the entity is, so parent getters never return undefined.
// Sources don't promise any order, so the managers enforce it:
// a child whose parent isn't cached yet is held back, and removing a parent removes its children first.
// A cached entity that moves to a parent that isn't cached is held back together with its descendants, so none of their data is lost.

export abstract class BaseManager<T extends Base<TData>, TData extends { id: string }> {
	public readonly cache: Map<string, T> = observable.map<string, T>({}, { deep: false })

	/** Finds an entity's parent. Unset for the top level. */
	private parentOf: ((entity: TData) => ParentRef) | undefined
	/** The managers of the level below. */
	private readonly children: LinkedManager[] = []
	/** The last data of every cached entity, so it can be held back again if its parent goes missing. */
	private readonly entities: Map<string, TData> = observable.map<string, TData>({}, { deep: false })
	/** Entities held back until their parent is cached, by parent manager and parent id. */
	private readonly pending = new Map<LinkedManager, Map<string, Map<string, TData>>>()

	constructor(
		protected readonly client: SofieClient,
		private readonly StructureCtor: new (client: SofieClient, data: TData, ...args: any[]) => T
	) {
		// The changes come from the managers' own methods, so mark those as actions.
		makeObservable(this, { apply: action, update: action, remove: action })
	}

	public update(data: TData, ...extraArgs: any[]): T {
		const existing = this.cache.get(data.id)

		if (existing) {
			existing._patch(data)
			return existing
		}

		const newInstance = new this.StructureCtor(this.client, data, ...extraArgs)
		this.cache.set(data.id, newInstance)

		return newInstance
	}

	/** Applies one event from a granular source, keeping parents before children. */
	public apply(event: { type: 'upsert'; entity: TData } | Remove): void {
		if (event.type === 'upsert') this.upsert(event.entity)
		else this.removeWithChildren(event.id)
	}

	public get(id: string): T | undefined {
		return this.cache.get(id)
	}

	public remove(id: string): boolean {
		return this.cache.delete(id)
	}

	public all(): T[] {
		return Array.from(this.cache.values())
	}

	/**
	 * The cached entities under one parent, sorted by rankOf.
	 * The parent manager is only needed where entities can have parents of more than one kind.
	 */
	public childrenOf(parentId: string, parentManager?: LinkedManager): T[] {
		const children: { rank: number; structure: T }[] = []
		for (const entity of this.entities.values()) {
			const structure = this.cache.get(entity.id)
			const parent = this.parentOf?.(entity)
			if (structure && parent?.id === parentId && (!parentManager || parent.manager === parentManager)) {
				children.push({ rank: this.rankOf(entity), structure })
			}
		}
		return children.sort((a, b) => a.rank - b.rank).map((child) => child.structure)
	}

	/** Where an entity goes among its siblings. Most levels have a rank; a level without one overrides this. */
	protected rankOf(entity: TData): number {
		return (entity as unknown as { rank: number }).rank
	}

	/** Links this manager below another one. Called by the subclass constructor. */
	protected linkToParent(manager: LinkedManager, idKey: keyof TData & string): void {
		this.linkToParents([manager], (entity) => ({ manager, id: String(entity[idKey]) }))
	}

	/**
	 * Links this manager below several others, for entities whose parent can be of more than one kind.
	 * parentOf tells, per entity, which of those managers holds its parent.
	 */
	protected linkToParents(managers: LinkedManager[], parentOf: (entity: TData) => ParentRef): void {
		this.parentOf = parentOf
		for (const manager of managers) manager.children.push(this as unknown as LinkedManager)
	}

	private upsert(entity: TData): void {
		// An upsert that changes nothing is skipped, so structures and reactions only hear about real changes.
		// Sources may re-send unchanged entities: the legacy mapper does for every entity it merges from more than one topic.
		if (this.cache.has(entity.id) && compareStructural(this.entities.get(entity.id), entity)) return

		this.forgetPending(entity.id)

		const parent = this.parentOf?.(entity)
		if (parent && !parent.manager.cache.has(parent.id)) {
			this.holdBack(parent, entity)
			return
		}

		this.entities.set(entity.id, entity)
		this.update(entity)
		for (const child of this.children) child.release(this as unknown as LinkedManager, entity.id)
	}

	private holdBack(parent: ParentRef, entity: TData): void {
		// A cached entity whose parent went missing is held back as well, so it never points to nothing.
		if (this.cache.has(entity.id)) this.retract(entity.id)

		let byParentId = this.pending.get(parent.manager)
		if (!byParentId) this.pending.set(parent.manager, (byParentId = new Map()))
		let held = byParentId.get(parent.id)
		if (!held) byParentId.set(parent.id, (held = new Map()))
		held.set(entity.id, entity)
	}

	/** Exposes the entities that were waiting for this parent. */
	private release(manager: LinkedManager, parentId: string): void {
		const held = this.pending.get(manager)?.get(parentId)
		if (!held) return

		this.pending.get(manager)?.delete(parentId)
		for (const entity of held.values()) this.upsert(entity)
	}

	/** Removes the entity's children first, then the entity itself. */
	private removeWithChildren(id: string): void {
		this.forgetPending(id)
		for (const child of this.children) child.removeAllUnder(this as unknown as LinkedManager, id)

		this.entities.delete(id)
		this.remove(id)
	}

	/** Removes every entity under a removed parent, held back ones included. */
	private removeAllUnder(manager: LinkedManager, parentId: string): void {
		const held = this.pending.get(manager)?.get(parentId)
		if (held) {
			this.pending.get(manager)?.delete(parentId)
			for (const id of held.keys()) {
				for (const child of this.children) child.removeAllUnder(this as unknown as LinkedManager, id)
			}
		}

		for (const [id, entity] of this.entities) {
			if (this.isUnder(entity, manager, parentId)) this.removeWithChildren(id)
		}
	}

	/** Takes a cached entity out of the cache, and holds back its descendants instead of removing them. */
	private retract(id: string): void {
		for (const child of this.children) child.holdBackAllUnder(this as unknown as LinkedManager, id)

		this.entities.delete(id)
		this.remove(id)
	}

	/** Holds back every cached entity under a parent that was taken out of the cache. */
	private holdBackAllUnder(manager: LinkedManager, parentId: string): void {
		for (const entity of this.entities.values()) {
			if (this.isUnder(entity, manager, parentId)) this.holdBack({ manager, id: parentId }, entity)
		}
	}

	/** Whether the entity's parent is this one: the same manager, and the same id. */
	private isUnder(entity: TData, manager: LinkedManager, parentId: string): boolean {
		const parent = this.parentOf?.(entity)
		return parent?.manager === manager && parent.id === parentId
	}

	/** Drops a held back entity, e.g. because it arrived again or was removed before its parent came. */
	private forgetPending(id: string): void {
		for (const byParentId of this.pending.values()) {
			for (const [parentId, held] of byParentId) {
				if (held.delete(id) && held.size === 0) byParentId.delete(parentId)
			}
		}
	}
}
