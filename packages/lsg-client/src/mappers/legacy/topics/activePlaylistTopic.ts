import type { ActivePlaylistEvent } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType } from '#lsg-client/contracts/entities.js'
import type { Snapshot } from '#lsg-client/mappers/legacy/snapshot.js'
import { TopicMapper } from '#lsg-client/mappers/legacy/topicMapper.js'

/** The status of the active playlist, as one entity. The timing of the current segment is added to that segment. */
export class ActivePlaylistTopic extends TopicMapper<'activePlaylist'> {
	constructor() {
		super('activePlaylist', [EntityType.ACTIVE_PLAYLIST, EntityType.SEGMENT])
	}

	protected map({ event: _event, id, ...playlist }: ActivePlaylistEvent, snapshot: Snapshot): void {
		// No id: no playlist is active.
		if (id === null) return

		snapshot.add(EntityType.ACTIVE_PLAYLIST, { ...playlist, id }, {})

		if (playlist.currentSegment) {
			const { expectedDurationMs, budgetDurationMs, countdownType, projectedEndTime } =
				playlist.currentSegment.timing
			snapshot.enrich(EntityType.SEGMENT, playlist.currentSegment.id, {
				timing: { expectedDurationMs, budgetDurationMs, countdownType, projectedEndTime },
			})
		}
	}
}
