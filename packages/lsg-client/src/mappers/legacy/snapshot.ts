import { Entities, EntityType } from '#lsg-client/contracts/entities.js'

/** One entity of a resolvedPlaylist message, with the parent id its remove would carry. */
export interface SnapshotEntry {
	type: EntityType
	entity: Entities[EntityType]
	parent: object
}

/** Every entity of one resolvedPlaylist message, flat. */
export class Snapshot {
	private readonly entries = new Map<string, SnapshotEntry>()

	add(type: EntityType, entity: Entities[EntityType], parent: object): void {
		this.entries.set(`${type}:${entity.id}`, { type, entity, parent })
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
