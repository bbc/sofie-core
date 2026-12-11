import { ResolvedSegment } from '@sofie-automation/live-status-gateway-api/dist'
import type { SegmentEntity } from '#lsg-client/contracts/entities.js'
import { Base } from './base.js'
import type { Part } from './part.js'
import type { Playlist } from './playlist.js'
import type { Rundown } from './rundown.js'
import { SofieClient } from '#lsg-client/client/index.js'

export class Segment extends Base<SegmentEntity> {
	public rundownId!: string
	public externalId!: string
	public identifier!: string
	public name!: string
	public rank!: number
	public isHidden!: boolean
	public publicData?: ResolvedSegment['publicData']
	public timing!: ResolvedSegment['timing']
	public additionalProperties?: ResolvedSegment['additionalProperties']

	constructor(client: SofieClient, data: SegmentEntity) {
		super(client)
		this.id = data.id
		this._applyData(data)
		this.observeFields()
	}

	/** The rundown this segment belongs to, or undefined while it isn't known (yet). */
	get rundown(): Rundown | undefined {
		return this.client.rundowns.get(this.rundownId)
	}

	/** The playlist this segment belongs to, or undefined while it isn't known (yet). */
	get playlist(): Playlist | undefined {
		return this.rundown?.playlist
	}

	/** The parts in this segment, sorted by rank. */
	get parts(): Part[] {
		return this.client.parts.childrenOf(this.id)
	}

	/** Whether the live part is in this segment. */
	get isLive(): boolean {
		return this.parts.some((part) => part.isLive)
	}

	/** Whether the next part is in this segment. */
	get isNext(): boolean {
		return this.parts.some((part) => part.isNext)
	}

	_patch(data: SegmentEntity): void {
		this._applyData(data)
		this.emit('update', this)
	}

	private _applyData(data: SegmentEntity): void {
		this.rundownId = data.rundownId
		this.externalId = data.externalId
		this.identifier = data.identifier
		this.name = data.name
		this.rank = data.rank
		this.isHidden = data.isHidden
		this.publicData = data.publicData
		this.timing = data.timing
		this.additionalProperties = data.additionalProperties
	}
}
