import { ActivePlaylistEvent } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType } from '#lsg-client/contracts/entities.js'
import type { Snapshot } from '#lsg-client/mappers/legacy/snapshot.js'
import { TopicMapper } from '#lsg-client/mappers/legacy/topicMapper.js'

/** Adds the status of the active playlist to that playlist, and the timing of the current segment to that segment. */
export class ActivePlaylistTopic extends TopicMapper<'activePlaylist'> {
	constructor() {
		super('activePlaylist', [EntityType.PLAYLIST, EntityType.SEGMENT])
	}

	protected map(
		{ id, timing, quickLoop, publicData, playoutState, currentSegment }: ActivePlaylistEvent,
		snapshot: Snapshot
	): void {
		// No id: no playlist is active.
		if (id === null) return

		const { timingMode: mode, startedPlayback, expectedStart, expectedDurationMs, expectedEnd } = timing
		snapshot.enrich(EntityType.PLAYLIST, id, {
			timing: { mode, startedPlayback, expectedStart, expectedDurationMs, expectedEnd },
			quickLoop,
			publicData,
			playoutState,
		})

		if (currentSegment) {
			const { expectedDurationMs, budgetDurationMs, countdownType, projectedEndTime } = currentSegment.timing
			snapshot.enrich(EntityType.SEGMENT, currentSegment.id, {
				timing: { expectedDurationMs, budgetDurationMs, countdownType, projectedEndTime },
			})
		}
	}
}
