import { BaseManager } from './base.js'
import { AbSession } from '#lsg-client/structures/abSession.js'
import type { AbSessionEntity } from '#lsg-client/contracts/entities.js'
import { SofieClient } from '#lsg-client/client/index.js'

export class AbSessionManager extends BaseManager<AbSession, AbSessionEntity> {
	constructor(client: SofieClient) {
		super(client, AbSession)
		this.linkToParent(client.playlists, 'playlistId')
	}

	/** AB sessions have no rank: they keep the order they arrived in. */
	protected override rankOf(): number {
		return 0
	}
}
