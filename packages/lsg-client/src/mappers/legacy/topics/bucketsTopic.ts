import type { BucketsEvent } from '@sofie-automation/live-status-gateway-api/dist'
import { AdLibParent, EntityType } from '#lsg-client/contracts/entities.js'
import type { Snapshot } from '#lsg-client/mappers/legacy/snapshot.js'
import { TopicMapper } from '#lsg-client/mappers/legacy/topicMapper.js'

/** The buckets of the studio and the adLibs in them. */
export class BucketsTopic extends TopicMapper<'buckets'> {
	constructor() {
		super('buckets', [EntityType.BUCKET, EntityType.AD_LIB])
	}

	protected map({ buckets }: BucketsEvent, snapshot: Snapshot): void {
		for (const { adLibs, ...bucket } of buckets) {
			snapshot.add(EntityType.BUCKET, bucket, {})
			const parent: AdLibParent = { type: EntityType.BUCKET, id: bucket.id }
			for (const adLib of adLibs) {
				snapshot.add(EntityType.AD_LIB, { ...adLib, parent }, { parent })
			}
		}
	}
}
