import type { ResolvedPlaylistEvent } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType, PlaylistEntity } from '#lsg-client/contracts/entities.js'
import { EntityMapper } from '#lsg-client/mappers/legacy/entityMapper.js'
import type { Snapshot } from '#lsg-client/mappers/legacy/snapshot.js'
import { RundownMapper } from './rundown/rundownMapper.js'

export class PlaylistMapper extends EntityMapper<EntityType.PLAYLIST, ResolvedPlaylistEvent, Record<string, never>> {
	private readonly rundowns = new RundownMapper()

	constructor() {
		super(EntityType.PLAYLIST)
	}

	protected toEntity({
		event: _event,
		rundowns: _rundowns,
		tTimers: _tTimers,
		...playlist
	}: ResolvedPlaylistEvent): PlaylistEntity {
		return playlist
	}

	protected override mapChildren(raw: ResolvedPlaylistEvent, playlist: PlaylistEntity, snapshot: Snapshot): void {
		this.rundowns.mapAll(raw.rundowns, { playlistId: playlist.id }, snapshot)
	}
}
