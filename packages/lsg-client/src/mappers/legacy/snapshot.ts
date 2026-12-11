import { Entities, EntityType } from '#lsg-client/contracts/entities.js'

/** One entity of an LSG message, with the parent id its remove would carry. */
export interface SnapshotEntry {
	type: EntityType
	entity: Entities[EntityType]
	parent: object
}

/** Every entity of one LSG message, or of the latest messages of all topics combined, flat. */
export class Snapshot {
	private readonly entries = new Map<string, SnapshotEntry>()

	add<K extends EntityType>(type: K, entity: Entities[K], parent: object): void {
		this.entries.set(`${type}:${entity.id}`, { type, entity, parent })
	}

	/**
	 * Adds every entry of another snapshot.
	 * An entity that is already here gets the other one's fields on top of its own: topics that describe the same entity are merged.
	 */
	merge(other: Snapshot): void {
		for (const [key, entry] of other.entries) {
			const existing = this.entries.get(key)
			if (!existing) {
				this.entries.set(key, entry)
				continue
			}

			// Both entries have the same type, so the merged entity is still one of that type.
			const entity = { ...existing.entity, ...entry.entity } as Entities[EntityType]
			this.entries.set(key, { type: entry.type, entity, parent: { ...existing.parent, ...entry.parent } })
		}
	}

	/** In the order they were added: parents before their children. */
	all(): IterableIterator<SnapshotEntry> {
		return this.entries.values()
	}

	/**
	 * The entries of this snapshot that are new or changed since the previous one.
	 * A topic that sent no new message hands over the same entity objects, so comparing them by reference is enough.
	 */
	changedSince(previous: Snapshot): SnapshotEntry[] {
		return [...this.entries]
			.filter(([key, entry]) => previous.entries.get(key)?.entity !== entry.entity)
			.map(([, entry]) => entry)
	}

	/** The entries of this snapshot that the next one no longer has. */
	missingFrom(next: Snapshot): SnapshotEntry[] {
		return [...this.entries].filter(([key]) => !next.entries.has(key)).map(([, entry]) => entry)
	}
}
