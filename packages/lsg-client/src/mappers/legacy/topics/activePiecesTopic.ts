import type { ActivePiecesEvent } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType } from '#lsg-client/contracts/entities.js'
import type { Snapshot } from '#lsg-client/mappers/legacy/snapshot.js'
import { TopicMapper } from '#lsg-client/mappers/legacy/topicMapper.js'

/** The pieces on air in the active playlist. */
export class ActivePiecesTopic extends TopicMapper<'activePieces'> {
	constructor() {
		super('activePieces', [EntityType.ACTIVE_PIECE])
	}

	protected map({ rundownPlaylistId: playlistId, activePieces }: ActivePiecesEvent, snapshot: Snapshot): void {
		// No playlist id: no playlist is active.
		if (playlistId === null) return

		for (const piece of activePieces) {
			snapshot.add(EntityType.ACTIVE_PIECE, { ...piece, playlistId }, { playlistId })
		}
	}
}
