import type { ResolvedPart } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType, PartEntity } from '#lsg-client/contracts/entities.js'
import { Emit, EntityMapper } from '#lsg-client/mappers/legacy/entityMapper.js'

export class PartMapper extends EntityMapper<
	EntityType.PART,
	ResolvedPart,
	Pick<PartEntity, 'playlistId' | 'rundownId' | 'segmentId'>
> {
	constructor(emit: Emit) {
		super(EntityType.PART, emit)
	}

	protected toEntity(
		{ pieces: _pieces, ...part }: ResolvedPart,
		parents: Pick<PartEntity, 'playlistId' | 'rundownId' | 'segmentId'>
	): PartEntity {
		return { ...part, ...parents }
	}
}
