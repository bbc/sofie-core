import {
	ActivePlaylistQuickLoop,
	PlaylistActivationStatus,
	ResolvedPlaylistTiming,
} from '@sofie-automation/live-status-gateway-api/dist'
import type { PlaylistEntity } from '#lsg-client/contracts/entities.js'
import { Base } from './base.js'
import { SofieClient } from '#lsg-client/client/index.js'

export type IPlaylist = PlaylistEntity

export class Playlist extends Base implements IPlaylist {
	id: string
	externalId: string
	currentPartInstanceId: string | null
	nextPartInstanceId: string | null
	playoutState?: any
	publicData?: any
	timing: ResolvedPlaylistTiming
	quickLoop?: ActivePlaylistQuickLoop | null | undefined
	additionalProperties?: Record<string, any> | undefined
	public name!: string
	public activationStatus: PlaylistActivationStatus

	// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
	constructor(client: SofieClient, status: PlaylistEntity) {
		super(client)
		this.id = status.id
		this.externalId = status.externalId
		this.currentPartInstanceId = status.currentPartInstanceId
		this.nextPartInstanceId = status.nextPartInstanceId
		this.playoutState = status.playoutState
		this.publicData = status.publicData
		this.timing = status.timing
		this.quickLoop = status.quickLoop
		this.additionalProperties = status.additionalProperties
		this.name = status.name
		this.activationStatus = status.activationStatus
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
	_patch(status: PlaylistEntity) {
		this.id = status.id
		this.externalId = status.externalId
		this.currentPartInstanceId = status.currentPartInstanceId
		this.nextPartInstanceId = status.nextPartInstanceId
		this.playoutState = status.playoutState
		this.publicData = status.publicData
		this.timing = status.timing
		this.quickLoop = status.quickLoop
		this.additionalProperties = status.additionalProperties
		this.name = status.name
		this.activationStatus = status.activationStatus

		this.emit('update', this)
	}
}
