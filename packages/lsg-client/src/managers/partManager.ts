import { BaseManager } from './base.js'
import { Part } from '#lsg-client/structures/part.js'
import { ResolvedPart } from '@sofie-automation/live-status-gateway-api/dist'
import { Playlist } from '#lsg-client/structures/playlist.js'
import { SofieClient } from '#lsg-client/client/index.js'

// These managers should't care about splitting the data out of the parent strucutre. The LSG handler should use a shim to only update the manager with relevant data.
export class PartManager extends BaseManager<Part, ResolvedPart> {
	constructor(client: SofieClient) {
		super(client, Part)
	}

	syncFromPlaylist(playlist: Playlist): void {
		const seenIds = new Set<string>()

		for (const rundown of playlist.rundowns) {
			for (const segment of rundown.segments) {
				for (const part of segment.parts) {
					seenIds.add(part.id)
					this.update(part, playlist.id, rundown.id, segment.id)
				}
			}
		}

		for (const id of this.cache.keys()) {
			if (!seenIds.has(id)) {
				this.remove(id)
			}
		}
	}
}
