import type { SegmentsEvent } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType } from '#lsg-client/contracts/entities.js'
import type { Snapshot } from '#lsg-client/mappers/legacy/snapshot.js'
import { TopicMapper } from '#lsg-client/mappers/legacy/topicMapper.js'

/** The timing of the segments of the active playlist, added to the segments the resolvedPlaylist topic creates. */
export class SegmentsTopic extends TopicMapper<'segments'> {
	constructor() {
		super('segments', [EntityType.SEGMENT])
	}

	protected map({ segments }: SegmentsEvent, snapshot: Snapshot): void {
		for (const { id, timing } of segments) {
			const { expectedDurationMs, budgetDurationMs, countdownType } = timing
			snapshot.enrich(EntityType.SEGMENT, id, { timing: { expectedDurationMs, budgetDurationMs, countdownType } })
		}
	}
}
