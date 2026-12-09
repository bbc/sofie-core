import { Entities, EntityType } from '#lsg-client/contracts/entities.js'
import type { GranularEvents } from '#lsg-client/contracts/granularSource.js'

/** Hands an event to the LegacyMapper, which emits it. */
export type Emit = <K extends EntityType>(topic: K, ...args: GranularEvents[K]) => void

// One mapper per level of the resolved playlist.
// Each one emits its own entities and hands their children, with their parent ids, to the mapper of the level below.

/**
 * Maps the children of one parent at a time.
 * That is the unit removals are found in: the children a parent had last time, minus the ones it has now.
 */
export abstract class EntityMapper<K extends EntityType, TRaw, TParents> {
	constructor(
		private readonly type: K,
		protected readonly emit: Emit
	) {}

	/** Emits every given child of one parent, and hands their own children down. */
	mapAll(raws: TRaw[], parents: TParents): void {
		for (const raw of raws) {
			const entity = this.toEntity(raw, parents)
			// TypeScript can't match the upsert to GranularEvents[K] while K is still generic.
			this.emit(this.type, ...([{ type: 'upsert', entity }] as GranularEvents[K]))
			this.mapChildren(raw, entity)
		}
	}

	/** The flat entity: the raw data without its children, plus its parent ids. */
	protected abstract toEntity(raw: TRaw, parents: TParents): Entities[K]

	/** Hands the children of one entity to the mapper of the level below. */
	protected mapChildren(_raw: TRaw, _entity: Entities[K]): void {
		// Nothing by default: the lowest level has no children.
	}
}
