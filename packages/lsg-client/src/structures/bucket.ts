import type { BucketEntity } from '#lsg-client/contracts/entities.js'
import { Base } from './base.js'
import type { AdLib } from './adLib.js'
import { SofieClient } from '#lsg-client/client/index.js'

export class Bucket extends Base<BucketEntity> {
	public name!: string

	constructor(client: SofieClient, data: BucketEntity) {
		super(client)
		this.id = data.id
		this._applyData(data)
		this.observeFields()
	}

	/** The adLibs in this bucket. */
	get adLibs(): AdLib[] {
		return this.client.adLibs.childrenOf(this.id, this.client.buckets)
	}

	_patch(data: BucketEntity): void {
		this._applyData(data)
		this.emit('update', this)
	}

	private _applyData(data: BucketEntity): void {
		this.name = data.name
	}
}
