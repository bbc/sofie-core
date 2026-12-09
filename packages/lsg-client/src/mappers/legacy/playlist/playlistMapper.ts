import type { ResolvedPlaylistEvent } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType, PlaylistEntity } from '#lsg-client/contracts/entities.js'
import { Emit, EntityMapper } from '#lsg-client/mappers/legacy/entityMapper.js'
import { RundownMapper } from './rundown/rundownMapper.js'

export class PlaylistMapper extends EntityMapper<EntityType.PLAYLIST, ResolvedPlaylistEvent, Record<string, never>> {
	private readonly rundowns = new RundownMapper(this.emit)

	constructor(emit: Emit) {
		super(EntityType.PLAYLIST, emit)
	}

	protected toEntity({
		event: _event,
		rundowns: _rundowns,
		tTimers: _tTimers,
		...playlist
	}: ResolvedPlaylistEvent): PlaylistEntity {
		return playlist
	}

	protected override mapChildren(raw: ResolvedPlaylistEvent, playlist: PlaylistEntity): void {
		this.rundowns.mapAll(raw.rundowns, { playlistId: playlist.id })
	}
}
