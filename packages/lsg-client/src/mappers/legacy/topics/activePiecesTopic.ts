import type { ActivePiecesEvent } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType } from '#lsg-client/contracts/entities.js'
import type { Snapshot } from '#lsg-client/mappers/legacy/snapshot.js'
import { TopicMapper } from '#lsg-client/mappers/legacy/topicMapper.js'

/** Marks the pieces on air in the active playlist. */
export class ActivePiecesTopic extends TopicMapper<'activePieces'> {
	constructor() {
		super('activePieces', [EntityType.PIECE])
	}

	protected map({ activePieces }: ActivePiecesEvent, snapshot: Snapshot): void {
		for (const { id: instanceId, abSessions } of activePieces) {
			// The gateway sends the piece instance id here, which the resolvedPlaylist topic has as instanceId.
			// The AB sessions here carry the assigned players, so they replace the resolved ones when there are any.
			snapshot.enrichWhere(EntityType.PIECE, (piece) => piece.instanceId === instanceId, {
				isActive: true,
				abSessions: abSessions?.length ? abSessions : undefined,
			})
		}
	}
}
