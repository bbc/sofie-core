import type { ResolvedPiece } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType, PieceEntity } from '#lsg-client/contracts/entities.js'
import { EntityMapper } from '#lsg-client/mappers/legacy/entityMapper.js'

export class PieceMapper extends EntityMapper<EntityType.PIECE, ResolvedPiece, Pick<PieceEntity, 'partId'>> {
	constructor() {
		super(EntityType.PIECE)
	}

	protected toEntity(piece: ResolvedPiece, parent: Pick<PieceEntity, 'partId'>): PieceEntity {
		return { ...piece, ...parent }
	}
}
