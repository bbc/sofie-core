import type { ResolvedPart } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType, PartEntity } from '#lsg-client/contracts/entities.js'
import { EntityMapper } from '#lsg-client/mappers/legacy/entityMapper.js'
import type { Snapshot } from '#lsg-client/mappers/legacy/snapshot.js'
import { PieceMapper } from './piece/pieceMapper.js'

export class PartMapper extends EntityMapper<EntityType.PART, ResolvedPart, Pick<PartEntity, 'segmentId'>> {
	private readonly pieces = new PieceMapper()

	constructor() {
		super(EntityType.PART)
	}

	protected toEntity({ pieces: _pieces, ...part }: ResolvedPart, parent: Pick<PartEntity, 'segmentId'>): PartEntity {
		return { ...part, ...parent }
	}

	protected override mapChildren(raw: ResolvedPart, part: PartEntity, snapshot: Snapshot): void {
		this.pieces.mapAll(raw.pieces, { partId: part.id }, snapshot)
	}
}
