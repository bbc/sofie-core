import { ResolvedPiece } from '@sofie-automation/live-status-gateway-api/dist'
import type { PieceEntity } from '#lsg-client/contracts/entities.js'
import { Base } from './base.js'
import type { Part } from './part.js'
import type { Playlist } from './playlist.js'
import type { Rundown } from './rundown.js'
import type { Segment } from './segment.js'
import { SofieClient } from '#lsg-client/client/index.js'

export class Piece extends Base<PieceEntity> {
	public partId!: string
	public instanceId?: string
	public externalId!: string
	public name!: string
	public priority!: number
	public sourceLayerId!: string
	public outputLayerId!: string
	public createdByAdLib!: boolean
	public invalid!: boolean
	public publicData?: ResolvedPiece['publicData']
	public timing!: ResolvedPiece['timing']
	public tags?: string[]
	public abSessions?: ResolvedPiece['abSessions']
	/** Whether the piece is on air. */
	public isActive!: boolean

	constructor(client: SofieClient, data: PieceEntity) {
		super(client)
		this.id = data.id
		this._applyData(data)
		this.observeFields()
	}

	/** The part this piece belongs to, or undefined while it isn't known (yet). */
	get part(): Part | undefined {
		return this.client.parts.get(this.partId)
	}

	/** The segment this piece belongs to, or undefined while it isn't known (yet). */
	get segment(): Segment | undefined {
		return this.part?.segment
	}

	/** The rundown this piece belongs to, or undefined while it isn't known (yet). */
	get rundown(): Rundown | undefined {
		return this.part?.rundown
	}

	/** The playlist this piece belongs to, or undefined while it isn't known (yet). */
	get playlist(): Playlist | undefined {
		return this.part?.playlist
	}

	_patch(data: PieceEntity): void {
		this._applyData(data)
		this.emit('update', this)
	}

	private _applyData(data: PieceEntity): void {
		this.partId = data.partId
		this.instanceId = data.instanceId
		this.externalId = data.externalId
		this.name = data.name
		this.priority = data.priority
		this.sourceLayerId = data.sourceLayerId
		this.outputLayerId = data.outputLayerId
		this.createdByAdLib = data.createdByAdLib
		this.invalid = data.invalid
		this.publicData = data.publicData
		this.timing = data.timing
		this.tags = data.tags
		this.abSessions = data.abSessions
		this.isActive = data.isActive ?? false
	}
}
