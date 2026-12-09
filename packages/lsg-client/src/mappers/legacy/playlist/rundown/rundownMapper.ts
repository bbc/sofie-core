import type { ResolvedRundown } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType, RundownEntity } from '#lsg-client/contracts/entities.js'
import { Emit, EntityMapper } from '#lsg-client/mappers/legacy/entityMapper.js'
import { SegmentMapper } from './segment/segmentMapper.js'

export class RundownMapper extends EntityMapper<
	EntityType.RUNDOWN,
	ResolvedRundown,
	Pick<RundownEntity, 'playlistId'>
> {
	private readonly segments = new SegmentMapper(this.emit)

	constructor(emit: Emit) {
		super(EntityType.RUNDOWN, emit)
	}

	protected toEntity(
		{ segments: _segments, ...rundown }: ResolvedRundown,
		parents: Pick<RundownEntity, 'playlistId'>
	): RundownEntity {
		return { ...rundown, ...parents }
	}

	protected override mapChildren(raw: ResolvedRundown, rundown: RundownEntity): void {
		this.segments.mapAll(raw.segments, { playlistId: rundown.playlistId, rundownId: rundown.id })
	}
}
