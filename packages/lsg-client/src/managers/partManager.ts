import { BaseManager } from './base.js'
import { Part } from '#lsg-client/structures/part.js'
import type { PartEntity } from '#lsg-client/contracts/entities.js'
import { SofieClient } from '#lsg-client/client/index.js'

export class PartManager extends BaseManager<Part, PartEntity> {
	constructor(client: SofieClient) {
		super(client, Part)
		this.linkToParent(client.segments, 'segmentId')
	}
}
