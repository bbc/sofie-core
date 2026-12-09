import type { ResolvedSegment } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType, SegmentEntity } from '#lsg-client/contracts/entities.js'
import { Emit, EntityMapper } from '#lsg-client/mappers/legacy/entityMapper.js'
import { PartMapper } from './part/partMapper.js'

export class SegmentMapper extends EntityMapper<
	EntityType.SEGMENT,
	ResolvedSegment,
	Pick<SegmentEntity, 'playlistId' | 'rundownId'>
> {
	private readonly parts = new PartMapper(this.emit)

	constructor(emit: Emit) {
		super(EntityType.SEGMENT, emit)
	}

	protected toEntity(
		{ parts: _parts, sourceLayers: _sourceLayers, outputLayers: _outputLayers, ...segment }: ResolvedSegment,
		parents: Pick<SegmentEntity, 'playlistId' | 'rundownId'>
	): SegmentEntity {
		return { ...segment, ...parents }
	}

	protected override mapChildren(raw: ResolvedSegment, segment: SegmentEntity): void {
		this.parts.mapAll(raw.parts, {
			playlistId: segment.playlistId,
			rundownId: segment.rundownId,
			segmentId: segment.id,
		})
	}
}
