import { proxy } from 'valtio/vanilla'
import { SofieClient } from '#lsg-client/client/index.js'
import { Base } from '#lsg-client/structures/base.js'
import type { Remove } from '#lsg-client/contracts/granularSource.js'

export abstract class BaseManager<T extends Base<TData>, TData extends { id: string }> {
	public readonly cache = new Map<string, T>()
	public revision = 0

	constructor(
		protected readonly client: SofieClient,
		private readonly StructureCtor: new (client: SofieClient, data: TData, ...args: any[]) => T
	) {
		return proxy(this)
	}

	public update(data: TData, ...extraArgs: any[]): T {
		const existing = this.cache.get(data.id)

		if (existing) {
			existing._patch(data)
			this.revision++
			return existing
		}

		const newInstance = new this.StructureCtor(this.client, data, ...extraArgs)
		this.cache.set(data.id, newInstance)
		this.revision++

		return newInstance
	}

	/** Applies one event from a granular source. */
	public apply(event: { type: 'upsert'; entity: TData } | Remove): void {
		if (event.type === 'upsert') this.update(event.entity)
		else this.remove(event.id)
	}

	public get(id: string): T | undefined {
		return this.cache.get(id)
	}

	public remove(id: string): boolean {
		const removed = this.cache.delete(id)
		if (removed) {
			this.revision++
		}
		return removed
	}

	public all(): T[] {
		return Array.from(this.cache.values())
	}
}
