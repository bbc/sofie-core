import { SofieClient } from '#lsg-client/client/index.js'
import { LiveStatusGatewayClient, isLiveStatusEventName } from '#lsg-client/connection/lsgConnection.js'
import type { Unsubscribe } from '#lsg-client/contracts/eventSource.js'
import { EntityType } from '#lsg-client/contracts/entities.js'
import type { IGranularSource } from '#lsg-client/contracts/granularSource.js'

// TODO: use the LSG types for this somehow. We possibly need to change the LSG types.
export enum LSGEvents {
	PLAYLIST = EntityType.PLAYLIST,
	RUNDOWN = EntityType.RUNDOWN,
	SEGMENT = EntityType.SEGMENT,
	PART = EntityType.PART,
	PIECE = 'piece',
	SOURCE_LAYER = 'sourceLayer',
	OUTPUT_LAYER = 'output',
	AB_SESSION = 'abSession',
	T_TIMER = 'tTimer',
	RESOLVED_PLAYLIST = 'resolvedPlaylist',
	HEARTBEAT = 'heartbeat',
}

export interface _lsgSubscribable {
	onPlaylist: () => void
	onRundown: () => void
	onSegment: () => void
	onPart: () => void
	onPiece: () => void
	onSourceLayer: () => void
	onOutputLayer: () => void
	onAbSession: () => void
	onTtimer: () => void
}

// eslint-disable-next-line @sofie-automation/require-typed-object-values-and-entries
const LSG_EVENT_VALUES = new Set<string>(Object.values(LSGEvents))

export function isLSGEvent(event: string): event is LSGEvents {
	return LSG_EVENT_VALUES.has(event)
}

// LSG handler takes topic updates from the provider (separated due to the current monolithic updates so only that layer has to change as the LSG gets support for gradual updates eventually)
// The socket itself, the topic subscriptions and the message parsing are owned by the LiveStatusGatewayClient.
// This class feeds the registry managers.
export class LSGHandler {
	/** Unsubscribe functions of the listeners that re-emit an LSG event on the SofieClient, one per event the client listens to. */
	private readonly forwarders = new Map<LSGEvents, Unsubscribe>()

	constructor(
		private readonly client: SofieClient,
		private readonly connection: LiveStatusGatewayClient,
		private readonly source: IGranularSource
	) {
		// Playlists still come from the resolvedPlaylist topic, until their manager takes entities.
		// Registering this listener subscribes to the topic, and keeps it subscribed for as long as the handler lives.
		this.connection.on('resolvedPlaylist', (data) => this.client.playlists.update(data))

		this.source.on(EntityType.SEGMENT, (event) => {
			if (event.type === 'upsert') this.client.segments.update(event.entity)
			else this.client.segments.remove(event.id)
		})

		this.source.on(EntityType.PART, (event) => {
			if (event.type === 'upsert') this.client.parts.update(event.entity)
			else this.client.parts.remove(event.id)
		})
	}

	ensureSubscribed(event: LSGEvents): void {
		if (this.forwarders.has(event)) return

		// The per-entity topics are not served by the Live Status Gateway yet.
		if (!isLiveStatusEventName(event)) return

		this.forwarders.set(
			event,
			this.connection.on(event, (data: unknown) => this.client.emit(event, data))
		)
	}

	maybeUnsubscribe(event: LSGEvents): void {
		const unsubscribe = this.forwarders.get(event)
		if (!unsubscribe) return

		this.forwarders.delete(event)
		unsubscribe()
	}
}
