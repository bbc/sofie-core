import { ResolvedPart, ResolvedPartState } from '@sofie-automation/live-status-gateway-api/dist'
import type { PartEntity } from '#lsg-client/contracts/entities.js'
import { Base } from './base.js'
import type { Playlist } from './playlist.js'
import type { Rundown } from './rundown.js'
import type { Segment } from './segment.js'
import { SofieClient } from '#lsg-client/client/index.js'

export class Part extends Base<PartEntity> {
	public playlistId!: string
	public rundownId!: string
	public segmentId!: string
	public name!: string
	public autoNext?: boolean
	public instanceId!: string
	public externalId!: string
	public rank!: number
	public invalid!: boolean
	public floated!: boolean
	public untimed!: boolean
	public invalidReason?: ResolvedPart['invalidReason']
	public state?: ResolvedPartState
	public createdByAdLib!: boolean
	public publicData?: ResolvedPart['publicData']
	public timing!: ResolvedPart['timing']
	public additionalProperties?: ResolvedPart['additionalProperties']

	constructor(client: SofieClient, data: PartEntity) {
		super(client)
		this.id = data.id
		this.playlistId = data.playlistId
		this.rundownId = data.rundownId
		this.segmentId = data.segmentId
		this._applyData(data)
	}

	/** The segment this part belongs to, or undefined while it isn't known (yet). */
	get segment(): Segment | undefined {
		return this.client.segments.get(this.segmentId)
	}

	/** The rundown this part belongs to, or undefined while it isn't known (yet). */
	get rundown(): Rundown | undefined {
		return this.client.rundowns.get(this.rundownId)
	}

	/** The playlist this part belongs to, or undefined while it isn't known (yet). */
	get playlist(): Playlist | undefined {
		return this.client.playlists.get(this.playlistId)
	}

	get isLive(): boolean {
		return this.state === ResolvedPartState.CURRENT
	}

	// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
	async take() {
		return this.client.rest.playlists.take({
			playlistId: this.playlistId,
			takeRequest: { fromPartInstanceId: this.instanceId },
		})
	}

	// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
	async rename(newName: string) {
		const studioId = this.client.studioId
		if (!studioId) {
			throw new Error('studioId is required for part.rename() — set it in SofieClient options')
		}
		return this.client.rest.ingest.putPart({
			studioId,
			playlistId: this.playlistId,
			rundownId: this.rundownId,
			segmentId: this.segmentId,
			partId: this.id,
			part: {
				externalId: this.externalId,
				name: newName,
				rank: this.rank,
			},
		})
	}

	_patch(data: PartEntity): void {
		this._applyData(data)
		this.emit('update', this)
	}

	private _applyData(data: PartEntity): void {
		this.name = data.name
		this.autoNext = data.autoNext
		this.instanceId = data.instanceId
		this.externalId = data.externalId
		this.rank = data.rank
		this.invalid = data.invalid
		this.floated = data.floated
		this.untimed = data.untimed
		this.invalidReason = data.invalidReason
		this.state = data.state
		this.createdByAdLib = data.createdByAdLib
		this.publicData = data.publicData
		this.timing = data.timing
		this.additionalProperties = data.additionalProperties
	}
}
