import type { ResolvedPlaylistEvent } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType, PlaylistEntity } from '#lsg-client/contracts/entities.js'
import { EntityMapper } from '#lsg-client/mappers/legacy/entityMapper.js'
import type { Snapshot } from '#lsg-client/mappers/legacy/snapshot.js'
import { RundownMapper } from './rundown/rundownMapper.js'
import { OutputLayerMapper } from './outputLayer/outputLayerMapper.js'
import { SourceLayerMapper } from './sourceLayer/sourceLayerMapper.js'
import { TTimerMapper } from './tTimer/tTimerMapper.js'

export class PlaylistMapper extends EntityMapper<EntityType.PLAYLIST, ResolvedPlaylistEvent, Record<string, never>> {
	private readonly rundowns = new RundownMapper()
	private readonly sourceLayers = new SourceLayerMapper()
	private readonly outputLayers = new OutputLayerMapper()
	private readonly tTimers = new TTimerMapper()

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
		const parent = { playlistId: playlist.id }
		this.rundowns.mapAll(raw.rundowns, parent, snapshot)
		this.tTimers.mapAll(raw.tTimers, parent, snapshot)

		// Every segment lists the layers it uses; the snapshot keeps each layer once.
		const segments = raw.rundowns.flatMap((rundown) => rundown.segments)
		this.sourceLayers.mapAll(
			segments.flatMap((segment) => segment.sourceLayers),
			parent,
			snapshot
		)
		this.outputLayers.mapAll(
			segments.flatMap((segment) => segment.outputLayers),
			parent,
			snapshot
		)
	}
}
