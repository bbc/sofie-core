import { BaseManager } from './base.js'
import { Bucket } from '#lsg-client/structures/bucket.js'
import type { BucketEntity } from '#lsg-client/contracts/entities.js'
import { SofieClient } from '#lsg-client/client/index.js'

export class BucketManager extends BaseManager<Bucket, BucketEntity> {
	constructor(client: SofieClient) {
		super(client, Bucket)
	}
}
