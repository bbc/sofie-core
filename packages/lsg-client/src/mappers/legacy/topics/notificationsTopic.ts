import type { NotificationsEvent } from '@sofie-automation/live-status-gateway-api/dist'
import { EntityType } from '#lsg-client/contracts/entities.js'
import type { Snapshot } from '#lsg-client/mappers/legacy/snapshot.js'
import { TopicMapper } from '#lsg-client/mappers/legacy/topicMapper.js'

/** The notifications that are active right now. */
export class NotificationsTopic extends TopicMapper<'notifications'> {
	constructor() {
		super('notifications', [EntityType.NOTIFICATION])
	}

	protected map({ activeNotifications }: NotificationsEvent, snapshot: Snapshot): void {
		for (const notification of activeNotifications) {
			snapshot.add(EntityType.NOTIFICATION, { ...notification, id: notification._id }, {})
		}
	}
}
