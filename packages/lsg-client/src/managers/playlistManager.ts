import { BaseManager } from './base.js'
import { SofieClient } from '#lsg-client/client/index.js'
import { Playlist } from '#lsg-client/structures/playlist.js'
import type { PlaylistEntity } from '#lsg-client/contracts/entities.js'

export class PlaylistManager extends BaseManager<Playlist, PlaylistEntity> {
	// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
	constructor(client: SofieClient) {
		// We pass the Playlist class itself here
		super(client, Playlist)
	}
}
