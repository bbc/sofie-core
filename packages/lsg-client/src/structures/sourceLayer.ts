import type { SourceLayerEntity } from '#lsg-client/contracts/entities.js'
import { Base } from './base.js'
import type { Playlist } from './playlist.js'
import { SofieClient } from '#lsg-client/client/index.js'

export class SourceLayer extends Base<SourceLayerEntity> {
	public playlistId!: string
	public name!: string
	public abbreviation!: string
	public isHidden!: boolean
	public type!: number
	public rank!: number

	constructor(client: SofieClient, data: SourceLayerEntity) {
		super(client)
		this.id = data.id
		this._applyData(data)
		this.observeFields()
	}

	/** The playlist this layer belongs to, or undefined while it isn't known (yet). */
	get playlist(): Playlist | undefined {
		return this.client.playlists.get(this.playlistId)
	}

	_patch(data: SourceLayerEntity): void {
		this._applyData(data)
		this.emit('update', this)
	}

	private _applyData(data: SourceLayerEntity): void {
		this.playlistId = data.playlistId
		this.name = data.name
		this.abbreviation = data.abbreviation
		this.isHidden = data.isHidden
		this.type = data.type
		this.rank = data.rank
	}
}
