import {
	ActivePlaylistQuickLoop,
	PlaylistActivationStatus,
	ResolvedPlaylistEvent,
	ResolvedPlaylistTiming,
	ResolvedRundown,
	TTimerStatus,
} from '@sofie-automation/live-status-gateway-api/dist'
import { Base } from './base.js'
import { SofieClient } from '#lsg-client/client/index.js'

export type IPlaylist = Omit<ResolvedPlaylistEvent, 'event'>

export class Playlist extends Base implements IPlaylist {
	id: string
	externalId: string
	currentPartInstanceId: string | null
	nextPartInstanceId: string | null
	playoutState?: any
	publicData?: any
	timing: ResolvedPlaylistTiming
	tTimers: TTimerStatus[]
	quickLoop?: ActivePlaylistQuickLoop | null | undefined
	rundowns: ResolvedRundown[]
	additionalProperties?: Record<string, any> | undefined
	public name!: string
	public activationStatus: PlaylistActivationStatus

	// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
	constructor(client: SofieClient, status: ResolvedPlaylistEvent) {
		super(client)
		this.id = status.id
		this.externalId = status.externalId
		this.currentPartInstanceId = status.currentPartInstanceId
		this.nextPartInstanceId = status.nextPartInstanceId
		this.playoutState = status.playoutState
		this.publicData = status.publicData
		this.timing = status.timing
		this.tTimers = status.tTimers
		this.quickLoop = status.quickLoop
		this.rundowns = status.rundowns
		this.additionalProperties = status.additionalProperties
		this.name = status.name
		this.activationStatus = status.activationStatus
		this.client.segments.syncFromPlaylist(this)
		this.client.parts.syncFromPlaylist(this)
	}

	// Command: Typed to the OpenAPI spec
	// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
	async activate() {
		return this.client.rest.playlists.activate({
			playlistId: this.id,
			activateRequest: { rehearsal: false },
		})
	}

	// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
	_patch(status: ResolvedPlaylistEvent) {
		this.id = status.id
		this.externalId = status.externalId
		this.currentPartInstanceId = status.currentPartInstanceId
		this.nextPartInstanceId = status.nextPartInstanceId
		this.playoutState = status.playoutState
		this.publicData = status.publicData
		this.timing = status.timing
		this.tTimers = status.tTimers
		this.quickLoop = status.quickLoop
		this.rundowns = status.rundowns
		this.additionalProperties = status.additionalProperties
		this.name = status.name
		this.activationStatus = status.activationStatus

		this.client.segments.syncFromPlaylist(this)
		this.client.parts.syncFromPlaylist(this)
		this.emit('update', this)
	}
}
