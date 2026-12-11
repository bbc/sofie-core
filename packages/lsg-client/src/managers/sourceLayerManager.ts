import { BaseManager } from './base.js'
import { SourceLayer } from '#lsg-client/structures/sourceLayer.js'
import type { SourceLayerEntity } from '#lsg-client/contracts/entities.js'
import { SofieClient } from '#lsg-client/client/index.js'

export class SourceLayerManager extends BaseManager<SourceLayer, SourceLayerEntity> {
	constructor(client: SofieClient) {
		super(client, SourceLayer)
		this.linkToParent(client.playlists, 'playlistId')
	}
}
