import { BaseManager } from './base.js'
import { Piece } from '#lsg-client/structures/piece.js'
import type { PieceEntity } from '#lsg-client/contracts/entities.js'
import { SofieClient } from '#lsg-client/client/index.js'

export class PieceManager extends BaseManager<Piece, PieceEntity> {
	constructor(client: SofieClient) {
		super(client, Piece)
		this.linkToParent(client.parts, 'partId')
	}

	/** Pieces have no rank: they are ordered by where they start in their part. */
	protected override rankOf(piece: PieceEntity): number {
		return piece.timing.startMs ?? 0
	}
}
