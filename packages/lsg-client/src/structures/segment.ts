import { ResolvedSegment } from '@sofie-automation/live-status-gateway-api/dist'
import { Base } from './base.js'
import { SofieClient } from '#lsg-client/client/index.js'

export class Segment extends Base<ResolvedSegment> {
	public playlistId!: string
	public rundownId!: string
	public externalId!: string
	public identifier!: string
	public name!: string
	public rank!: number
	public isHidden!: boolean
	public sourceLayers!: ResolvedSegment['sourceLayers']
	public outputLayers!: ResolvedSegment['outputLayers']
	public publicData?: ResolvedSegment['publicData']
	public timing!: ResolvedSegment['timing']
	public parts!: ResolvedSegment['parts']
	public additionalProperties?: ResolvedSegment['additionalProperties']

	constructor(client: SofieClient, data: ResolvedSegment, playlistId: string, rundownId: string) {
		super(client)
		this.id = data.id
		this.playlistId = playlistId
		this.rundownId = rundownId
		this._applyData(data)
	}

	_patch(data: ResolvedSegment): void {
		this._applyData(data)
		this.emit('update', this)
	}

	private _applyData(data: ResolvedSegment): void {
		this.externalId = data.externalId
		this.identifier = data.identifier
		this.name = data.name
		this.rank = data.rank
		this.isHidden = data.isHidden
		this.sourceLayers = data.sourceLayers
		this.outputLayers = data.outputLayers
		this.publicData = data.publicData
		this.timing = data.timing
		this.parts = data.parts
		this.additionalProperties = data.additionalProperties
	}
}
