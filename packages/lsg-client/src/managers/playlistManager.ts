import { BaseManager } from './base.js'
import { SofieClient } from '#lsg-client/client/index.js'
import { Playlist } from '#lsg-client/structures/playlist.js'
import { ResolvedPlaylistEvent } from '@sofie-automation/live-status-gateway-api/dist'

export class PlaylistManager extends BaseManager<Playlist, ResolvedPlaylistEvent> {
	// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
	constructor(client: SofieClient) {
		// We pass the Playlist class itself here
		super(client, Playlist)
	}
}
