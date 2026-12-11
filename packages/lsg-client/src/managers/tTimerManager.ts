import { BaseManager } from './base.js'
import { TTimer } from '#lsg-client/structures/tTimer.js'
import type { TTimerEntity } from '#lsg-client/contracts/entities.js'
import { SofieClient } from '#lsg-client/client/index.js'

export class TTimerManager extends BaseManager<TTimer, TTimerEntity> {
	constructor(client: SofieClient) {
		super(client, TTimer)
		this.linkToParent(client.playlists, 'playlistId')
	}

	/** T-timers have no rank: they are ordered by their index. */
	protected override rankOf(timer: TTimerEntity): number {
		return timer.index
	}
}
