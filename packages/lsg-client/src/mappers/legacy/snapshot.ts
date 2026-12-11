import { Entities, EntityType } from '#lsg-client/contracts/entities.js'

/** One entity of an LSG message, with the parent id its remove would carry. */
export interface SnapshotEntry {
	type: EntityType
	entity: Entities[EntityType]
	parent: object
}

/** Fields a topic adds to an entity another topic creates. Object fields (like timing) may be partial too, and undefined fields change nothing. */
export type Enrichment<T> = { [P in keyof T]?: T[P] extends object ? Partial<T[P]> : T[P] }

/** Every entity of one LSG message, or of the latest messages of all topics combined, flat. */
export class Snapshot {
	private readonly entries = new Map<string, SnapshotEntry>()
	private readonly enrichments: (
		| { key: string; fields: object }
		| { type: EntityType; matches: (entity: Entities[EntityType]) => boolean; fields: object }
	)[] = []

	add<K extends EntityType>(type: K, entity: Entities[K], parent: object): void {
		this.entries.set(`${type}:${entity.id}`, { type, entity, parent })
	}

	/**
	 * Adds fields to an entity that another topic creates.
	 * Dropped when no topic creates that entity, so a topic that only adds to an entity never makes a half-filled one.
	 */
	enrich<K extends EntityType>(type: K, id: string, fields: Enrichment<Entities[K]>): void {
		this.enrichments.push({ key: `${type}:${id}`, fields })
	}

	/** Like enrich, for entities found by another field than their id (e.g. a piece by its instance id). */
	enrichWhere<K extends EntityType>(
		type: K,
		matches: (entity: Entities[K]) => boolean,
		fields: Enrichment<Entities[K]>
	): void {
		// Only entities of this type are handed to it, so it may take the entity of its own type.
		this.enrichments.push({ type, matches: matches as (entity: Entities[EntityType]) => boolean, fields })
	}

	/**
	 * Adds every entry of another snapshot.
	 * An entity that is already here gets the other one's fields on top of its own: topics that describe the same entity are merged.
	 */
	merge(other: Snapshot): void {
		for (const [key, entry] of other.entries) {
			const existing = this.entries.get(key)
			this.entries.set(
				key,
				existing
					? {
							...entry,
							entity: this.combine(existing.entity, entry.entity),
							parent: { ...existing.parent, ...entry.parent },
						}
					: entry
			)
		}
	}

	/** Applies the enrichments of another snapshot to the entities here. Called once every topic is merged. */
	enrichFrom(other: Snapshot): void {
		for (const enrichment of other.enrichments) {
			if ('key' in enrichment) {
				const existing = this.entries.get(enrichment.key)
				if (existing)
					this.entries.set(enrichment.key, {
						...existing,
						entity: this.combine(existing.entity, enrichment.fields),
					})
				continue
			}

			for (const [key, entry] of this.entries) {
				if (entry.type !== enrichment.type || !enrichment.matches(entry.entity)) continue
				this.entries.set(key, { ...entry, entity: this.combine(entry.entity, enrichment.fields) })
			}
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

	/**
	 * The extra fields on top of the entity.
	 * A field the extra leaves undefined is left alone, and object fields on both sides (like timing) are combined the same way.
	 */
	private combine<T extends object>(entity: T, extra: object): T {
		const combined = { ...entity } as Record<string, unknown>
		for (const [key, value] of Object.entries<unknown>(extra as Record<string, unknown>)) {
			if (value === undefined) continue
			const current = combined[key]
			combined[key] =
				this.isPlainObject(current) && this.isPlainObject(value) ? this.combine(current, value) : value
		}
		// The extra fields come from the same entity type, so the result is still one of that type.
		return combined as T
	}

	private isPlainObject(value: unknown): value is object {
		return typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype
	}
}
