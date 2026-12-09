import { BaseManager } from './base.js'
import { Segment } from '#lsg-client/structures/segment.js'
import { ResolvedSegment } from '@sofie-automation/live-status-gateway-api/dist'
import { Playlist } from '#lsg-client/structures/playlist.js'
import { SofieClient } from '#lsg-client/client/index.js'

// same note as the part manager
export class SegmentManager extends BaseManager<Segment, ResolvedSegment> {
	constructor(client: SofieClient) {
		super(client, Segment)
	}

	syncFromPlaylist(playlist: Playlist): void {
		const seenIds = new Set<string>()

		for (const rundown of playlist.rundowns) {
			for (const segment of rundown.segments) {
				seenIds.add(segment.id)
				this.update(segment, playlist.id, rundown.id)
			}
		}

		for (const id of this.cache.keys()) {
			if (!seenIds.has(id)) {
				this.remove(id)
			}
		}
	}
}
