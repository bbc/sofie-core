import { EntityType } from '#lsg-client/contracts/entities.js'
import type { Unsubscribe } from '#lsg-client/contracts/eventSource.js'
import { GranularSource } from '#lsg-client/contracts/granularSource.js'
import type { ILegacyLsgSubscribable } from '#lsg-client/handlers/legacyLsgHandler.js'
import { PlaylistMapper } from './playlist/playlistMapper.js'

/**
 * Turns the monolithic resolvedPlaylist messages of the current LSG into granular entity events.
 * It listens to the LSG for as long as anyone listens to any of its entity topics.
 * Every message is emitted in full; the registry skips upserts that changed nothing.
 */
export class LegacyMapper extends GranularSource {
	private readonly activeTopics = new Set<EntityType>()
	private readonly playlists = new PlaylistMapper((topic, ...args) => this.emit(topic, ...args))
	private stopListening: Unsubscribe | undefined

	constructor(private readonly legacy: ILegacyLsgSubscribable) {
		super()
	}

	protected override onFirstListener(topic: EntityType): void {
		this.activeTopics.add(topic)
		this.stopListening ??= this.legacy.on('resolvedPlaylist', (data) => this.playlists.mapAll([data], {}))
	}

	protected override onLastListener(topic: EntityType): void {
		this.activeTopics.delete(topic)
		if (this.activeTopics.size > 0) return

		this.stopListening?.()
		this.stopListening = undefined
	}
}
