import type { ResolvedSegment } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType, SegmentEntity } from '#lsg-client/contracts/entities.js'
import { EntityMapper } from '#lsg-client/mappers/legacy/entityMapper.js'
import type { Snapshot } from '#lsg-client/mappers/legacy/snapshot.js'
import { PartMapper } from './part/partMapper.js'

export class SegmentMapper extends EntityMapper<
	EntityType.SEGMENT,
	ResolvedSegment,
	Pick<SegmentEntity, 'playlistId' | 'rundownId'>
> {
	private readonly parts = new PartMapper()

	constructor() {
		super(EntityType.SEGMENT)
	}

	protected toEntity(
		{ parts: _parts, sourceLayers: _sourceLayers, outputLayers: _outputLayers, ...segment }: ResolvedSegment,
		parents: Pick<SegmentEntity, 'playlistId' | 'rundownId'>
	): SegmentEntity {
		return { ...segment, ...parents }
	}

	protected override mapChildren(raw: ResolvedSegment, segment: SegmentEntity, snapshot: Snapshot): void {
		this.parts.mapAll(
			raw.parts,
			{
				playlistId: segment.playlistId,
				rundownId: segment.rundownId,
				segmentId: segment.id,
			},
			snapshot
		)
	}
}
