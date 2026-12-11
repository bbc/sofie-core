import { BaseManager } from './base.js'
import { Notification } from '#lsg-client/structures/notification.js'
import type { NotificationEntity } from '#lsg-client/contracts/entities.js'
import { SofieClient } from '#lsg-client/client/index.js'

export class NotificationManager extends BaseManager<Notification, NotificationEntity> {
	constructor(client: SofieClient) {
		super(client, Notification)
	}
}
