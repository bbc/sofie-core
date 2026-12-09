import { Entities, EntityType } from './entities.js'
import { EventSource, Unsubscribe } from './eventSource.js'

/** The entity was added or changed. Carries the full current entity. */
export type Upsert<K extends EntityType> = { type: 'upsert'; entity: Entities[K] }

/** The entity was removed. Carries its id and the ids of its parents. */
export type Remove<TParents = unknown> = { type: 'remove'; id: string } & TParents

export interface GranularEvents {
	[EntityType.PLAYLIST]: [Upsert<EntityType.PLAYLIST> | Remove]
	[EntityType.RUNDOWN]: [Upsert<EntityType.RUNDOWN> | Remove<{ playlistId: string }>]
	[EntityType.SEGMENT]: [Upsert<EntityType.SEGMENT> | Remove<{ playlistId: string; rundownId: string }>]
	[EntityType.PART]: [Upsert<EntityType.PART> | Remove<{ playlistId: string; rundownId: string; segmentId: string }>]
}

/**
 * A stream of per-entity upserts and removes.
 */
export interface IGranularSource {
	on<K extends EntityType>(topic: K, listener: (...args: GranularEvents[K]) => void): Unsubscribe
}

/** Base for granular sources: they only produce events, the listening side comes from EventSource. */
export abstract class GranularSource extends EventSource<GranularEvents> implements IGranularSource {}
