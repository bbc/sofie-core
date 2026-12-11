import type { ActivePlaylistEvent } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType } from '#lsg-client/contracts/entities.js'
import type { Snapshot } from '#lsg-client/mappers/legacy/snapshot.js'
import { TopicMapper } from '#lsg-client/mappers/legacy/topicMapper.js'

/** The status of the active playlist, as one entity. */
export class ActivePlaylistTopic extends TopicMapper<'activePlaylist'> {
	constructor() {
		super('activePlaylist', [EntityType.ACTIVE_PLAYLIST])
	}

	protected map({ event: _event, id, ...playlist }: ActivePlaylistEvent, snapshot: Snapshot): void {
		// No id: no playlist is active.
		if (id === null) return

		snapshot.add(EntityType.ACTIVE_PLAYLIST, { ...playlist, id }, {})
	}
}
