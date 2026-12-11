import type { StudioEvent } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType } from '#lsg-client/contracts/entities.js'
import type { Snapshot } from '#lsg-client/mappers/legacy/snapshot.js'
import { TopicMapper } from '#lsg-client/mappers/legacy/topicMapper.js'

/** The studio and the playlists in it. */
export class StudioTopic extends TopicMapper<'studio'> {
	constructor() {
		super('studio', [EntityType.STUDIO, EntityType.PLAYLIST_STATUS])
	}

	protected map({ event: _event, id, playlists, ...studio }: StudioEvent, snapshot: Snapshot): void {
		// No id: there is no studio (yet).
		if (id === null) return

		snapshot.add(EntityType.STUDIO, { ...studio, id }, {})
		for (const playlist of playlists) {
			snapshot.add(EntityType.PLAYLIST_STATUS, { ...playlist, studioId: id }, { studioId: id })
		}
	}
}
