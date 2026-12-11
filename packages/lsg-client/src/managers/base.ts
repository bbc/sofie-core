import { action, compareStructural, makeObservable, observable } from 'mobx'
import { SofieClient } from '#lsg-client/client/index.js'
import { Base } from '#lsg-client/structures/base.js'
import type { Remove } from '#lsg-client/contracts/granularSource.js'

/** The manager above or below this one. Its entity type differs from this manager's, so it isn't typed here. */
type LinkedManager = BaseManager<Base<any>, any>

// The registry guarantees that an entity's ancestors are cached whenever the entity is, so parent getters never return undefined.
// Sources don't promise any order, so the managers enforce it:
// a child whose parent isn't cached yet is held back, and removing a parent removes its children first.
// A cached entity that moves to a parent that isn't cached is held back together with its descendants, so none of their data is lost.

export abstract class BaseManager<T extends Base<TData>, TData extends { id: string }> {
	public readonly cache: Map<string, T> = observable.map<string, T>({}, { deep: false })

	/** The manager of the level above, and where the parent id is in an entity. Unset for the top level. */
	private parent: { manager: LinkedManager; idKey: string } | undefined
	/** The managers of the level below. */
	private readonly children: LinkedManager[] = []
	/** The last data of every cached entity, so it can be held back again if its parent goes missing. */
	private readonly entities: Map<string, TData> = observable.map<string, TData>({}, { deep: false })
	/** Entities held back until their parent is cached, by parent id. */
	private readonly pending = new Map<string, Map<string, TData>>()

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

	/** The cached entities under one parent, sorted by rankOf. */
	public childrenOf(parentId: string): T[] {
		const children: { rank: number; structure: T }[] = []
		for (const entity of this.entities.values()) {
			const structure = this.cache.get(entity.id)
			if (structure && this.parentIdOf(entity) === parentId) {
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
		this.parent = { manager, idKey }
		manager.children.push(this as unknown as LinkedManager)
	}

	private upsert(entity: TData): void {
		// An upsert that changes nothing is skipped, so structures and reactions only hear about real changes.
		// Sources may re-send unchanged entities: the legacy mapper does for every entity it merges from more than one topic.
		if (this.cache.has(entity.id) && compareStructural(this.entities.get(entity.id), entity)) return

		this.forgetPending(entity.id)

		if (this.parent) {
			const parentId = this.parentIdOf(entity)
			if (!this.parent.manager.cache.has(parentId)) {
				this.holdBack(parentId, entity)
				return
			}
		}

		this.entities.set(entity.id, entity)
		this.update(entity)
		for (const child of this.children) child.release(entity.id)
	}

	private holdBack(parentId: string, entity: TData): void {
		// A cached entity whose parent went missing is held back as well, so it never points to nothing.
		if (this.cache.has(entity.id)) this.retract(entity.id)

		let held = this.pending.get(parentId)
		if (!held) this.pending.set(parentId, (held = new Map()))
		held.set(entity.id, entity)
	}

	/** Exposes the entities that were waiting for this parent. */
	private release(parentId: string): void {
		const held = this.pending.get(parentId)
		if (!held) return

		this.pending.delete(parentId)
		for (const entity of held.values()) this.upsert(entity)
	}

	/** Removes the entity's children first, then the entity itself. */
	private removeWithChildren(id: string): void {
		this.forgetPending(id)
		for (const child of this.children) child.removeAllUnder(id)

		this.entities.delete(id)
		this.remove(id)
	}

	/** Removes every entity under a removed parent, held back ones included. */
	private removeAllUnder(parentId: string): void {
		const held = this.pending.get(parentId)
		if (held) {
			this.pending.delete(parentId)
			for (const id of held.keys()) {
				for (const child of this.children) child.removeAllUnder(id)
			}
		}

		for (const [id, entity] of this.entities) {
			if (this.parentIdOf(entity) === parentId) this.removeWithChildren(id)
		}
	}

	/** Takes a cached entity out of the cache, and holds back its descendants instead of removing them. */
	private retract(id: string): void {
		for (const child of this.children) child.holdBackAllUnder(id)

		this.entities.delete(id)
		this.remove(id)
	}

	/** Holds back every cached entity under a parent that was taken out of the cache. */
	private holdBackAllUnder(parentId: string): void {
		for (const entity of this.entities.values()) {
			if (this.parentIdOf(entity) === parentId) this.holdBack(parentId, entity)
		}
	}

	private parentIdOf(entity: TData): string {
		return String((entity as unknown as Record<string, unknown>)[this.parent?.idKey ?? ''])
	}

	/** Drops a held back entity, e.g. because it arrived again or was removed before its parent came. */
	private forgetPending(id: string): void {
		for (const [parentId, held] of this.pending) {
			if (held.delete(id) && held.size === 0) this.pending.delete(parentId)
		}
	}
}
