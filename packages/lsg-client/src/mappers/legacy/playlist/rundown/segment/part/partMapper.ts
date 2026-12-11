import type { ResolvedPart } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType, PartEntity } from '#lsg-client/contracts/entities.js'
import { EntityMapper } from '#lsg-client/mappers/legacy/entityMapper.js'

export class PartMapper extends EntityMapper<EntityType.PART, ResolvedPart, Pick<PartEntity, 'segmentId'>> {
	constructor() {
		super(EntityType.PART)
	}

	protected toEntity({ pieces: _pieces, ...part }: ResolvedPart, parent: Pick<PartEntity, 'segmentId'>): PartEntity {
		return { ...part, ...parent }
	}
}
