import { BaseManager } from './base.js'
import { Rundown } from '#lsg-client/structures/rundown.js'
import type { RundownEntity } from '#lsg-client/contracts/entities.js'
import { SofieClient } from '#lsg-client/client/index.js'

export class RundownManager extends BaseManager<Rundown, RundownEntity> {
	constructor(client: SofieClient) {
		super(client, Rundown)
		this.linkToParent(client.playlists, 'playlistId')
	}
}
