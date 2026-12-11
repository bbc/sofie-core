import { BaseManager } from './base.js'
import { Segment } from '#lsg-client/structures/segment.js'
import type { SegmentEntity } from '#lsg-client/contracts/entities.js'
import { SofieClient } from '#lsg-client/client/index.js'

export class SegmentManager extends BaseManager<Segment, SegmentEntity> {
	constructor(client: SofieClient) {
		super(client, Segment)
		this.linkToParent(client.rundowns, 'rundownId')
	}
}
