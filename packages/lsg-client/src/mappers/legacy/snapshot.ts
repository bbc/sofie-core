import { Entities, EntityType } from '#lsg-client/contracts/entities.js'

/** One entity of a resolvedPlaylist message, with the parent ids its remove would carry. */
export interface SnapshotEntry {
	type: EntityType
	entity: Entities[EntityType]
	parents: object
}

/** Every entity of one resolvedPlaylist message, flat. */
export class Snapshot {
	private readonly entries = new Map<string, SnapshotEntry>()

	add(type: EntityType, entity: Entities[EntityType], parents: object): void {
		this.entries.set(`${type}:${entity.id}`, { type, entity, parents })
	}

	/** In the order they were added: parents before their children. */
	all(): IterableIterator<SnapshotEntry> {
		return this.entries.values()
	}

	/** The entries of this snapshot that the next one no longer has. */
	missingFrom(next: Snapshot): SnapshotEntry[] {
		return [...this.entries].filter(([key]) => !next.entries.has(key)).map(([, entry]) => entry)
	}
}
