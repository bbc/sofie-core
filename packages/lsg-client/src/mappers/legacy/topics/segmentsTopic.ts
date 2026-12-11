import type { SegmentsEvent } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType } from '#lsg-client/contracts/entities.js'
import type { Snapshot } from '#lsg-client/mappers/legacy/snapshot.js'
import { TopicMapper } from '#lsg-client/mappers/legacy/topicMapper.js'

/** The segments of the active playlist, with their timing. */
export class SegmentsTopic extends TopicMapper<'segments'> {
	constructor() {
		super('segments', [EntityType.SEGMENT_STATUS])
	}

	protected map({ rundownPlaylistId: playlistId, segments }: SegmentsEvent, snapshot: Snapshot): void {
		// No playlist id: no playlist is active.
		if (playlistId === null) return

		for (const segment of segments) {
			snapshot.add(EntityType.SEGMENT_STATUS, { ...segment, playlistId }, { playlistId })
		}
	}
}
