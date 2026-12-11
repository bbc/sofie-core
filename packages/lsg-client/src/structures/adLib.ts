import { AdLibEntity, AdLibParent, EntityType } from '#lsg-client/contracts/entities.js'
import { Base } from './base.js'
import type { Bucket } from './bucket.js'
import type { Package } from './package.js'
import type { Part } from './part.js'
import type { Playlist } from './playlist.js'
import { SofieClient } from '#lsg-client/client/index.js'

/**
 * A rundown, global or bucket adLib: they look the same, and differ only in where they live.
 * Subclasses come where their behaviour differs, e.g. executing a bucket adLib.
 */
export class AdLib extends Base<AdLibEntity> {
	public parentRef!: AdLibParent
	public name!: string
	/** The name of the source layer. */
	public sourceLayer!: string
	/** The name of the output layer. */
	public outputLayer?: string
	public actionType!: AdLibEntity['actionType']
	public tags?: string[]
	public publicData?: AdLibEntity['publicData']
	public optionsSchema?: string
	/** Only bucket adLibs carry it. */
	public externalId?: string
	public additionalProperties?: AdLibEntity['additionalProperties']

	constructor(client: SofieClient, data: AdLibEntity) {
		super(client)
		this.id = data.id
		this._applyData(data)
		this.observeFields()
	}

	/** Where the adLib lives: its part (rundown adLib), its playlist (global adLib) or its bucket. */
	get parent(): Part | Playlist | Bucket | undefined {
		switch (this.parentRef.type) {
			case EntityType.PART:
				return this.client.parts.get(this.parentRef.id)
			case EntityType.PLAYLIST:
				return this.client.playlists.get(this.parentRef.id)
		}
		return this.client.buckets.get(this.parentRef.id)
	}

	/** The status of the media packages this adLib uses. */
	get packages(): Package[] {
		return this.client.packages.all().filter((pkg) => pkg.pieceOrAdLibId === this.id)
	}

	_patch(data: AdLibEntity): void {
		this._applyData(data)
		this.emit('update', this)
	}

	private _applyData(data: AdLibEntity): void {
		this.parentRef = data.parent
		this.name = data.name
		this.sourceLayer = data.sourceLayer
		this.outputLayer = data.outputLayer
		this.actionType = data.actionType
		this.tags = data.tags
		this.publicData = data.publicData
		this.optionsSchema = data.optionsSchema
		this.externalId = data.externalId
		this.additionalProperties = data.additionalProperties
	}
}
