import type { ResolvedPlaylistEvent } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType } from '#lsg-client/contracts/entities.js'
import type { Unsubscribe } from '#lsg-client/contracts/eventSource.js'
import { GranularEvents, GranularSource, Remove, Upsert } from '#lsg-client/contracts/granularSource.js'
import type { ILegacyLsgSubscribable } from '#lsg-client/handlers/legacyLsgHandler.js'
import { PlaylistMapper } from './playlist/playlistMapper.js'
import { Snapshot } from './snapshot.js'

/**
 * Turns the monolithic resolvedPlaylist messages of the current LSG into granular entity events.
 * It listens to the LSG for as long as anyone listens to any of its entity topics.
 * Every message is a complete snapshot: everything in it is upserted, and everything the previous one had but this one doesn't is removed.
 * The registry skips upserts that changed nothing.
 */
export class LegacyMapper extends GranularSource {
	private readonly activeTopics = new Set<EntityType>()
	private readonly playlists = new PlaylistMapper()
	private previous = new Snapshot()
	private stopListening: Unsubscribe | undefined

	constructor(private readonly legacy: ILegacyLsgSubscribable) {
		super()
	}

	protected override onFirstListener(topic: EntityType): void {
		this.activeTopics.add(topic)
		this.stopListening ??= this.legacy.on('resolvedPlaylist', (data) => this.handle(data))
	}

	protected override onLastListener(topic: EntityType): void {
		this.activeTopics.delete(topic)
		if (this.activeTopics.size > 0) return

		this.stopListening?.()
		this.stopListening = undefined
	}

	private handle(data: ResolvedPlaylistEvent): void {
		const next = new Snapshot()
		this.playlists.mapAll([data], {}, next)

		for (const { type, entity } of next.all()) this.send(type, { type: 'upsert', entity })
		for (const { type, entity, parents } of this.previous.missingFrom(next)) {
			this.send(type, { type: 'remove', id: entity.id, ...parents })
		}

		this.previous = next
	}

	private send(type: EntityType, event: Upsert<EntityType> | Remove<object>): void {
		// A snapshot entry doesn't link its type to its entity, so TypeScript can't check the event against the type.
		this.emit(type, ...([event] as unknown as GranularEvents[EntityType]))
	}
}
