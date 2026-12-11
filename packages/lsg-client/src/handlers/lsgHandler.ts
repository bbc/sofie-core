import { SofieClient } from '#lsg-client/client/index.js'
import { LiveStatusGatewayClient, isLiveStatusEventName } from '#lsg-client/connection/lsgConnection.js'
import type { Unsubscribe } from '#lsg-client/contracts/eventSource.js'
import { EntityType } from '#lsg-client/contracts/entities.js'
import type { IGranularSource } from '#lsg-client/contracts/granularSource.js'

export enum LSGEvents {
	PLAYLIST = EntityType.PLAYLIST,
	RUNDOWN = EntityType.RUNDOWN,
	SEGMENT = EntityType.SEGMENT,
	PART = EntityType.PART,
	PIECE = EntityType.PIECE,
	SOURCE_LAYER = EntityType.SOURCE_LAYER,
	OUTPUT_LAYER = EntityType.OUTPUT_LAYER,
	AB_SESSION = EntityType.AB_SESSION,
	T_TIMER = EntityType.T_TIMER,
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
		this.source.on(EntityType.STUDIO, (event) => this.client.studios.apply(event))
		this.source.on(EntityType.BUCKET, (event) => this.client.buckets.apply(event))
		this.source.on(EntityType.PLAYLIST, (event) => this.client.playlists.apply(event))
		this.source.on(EntityType.RUNDOWN, (event) => this.client.rundowns.apply(event))
		this.source.on(EntityType.SEGMENT, (event) => this.client.segments.apply(event))
		this.source.on(EntityType.PART, (event) => this.client.parts.apply(event))
		this.source.on(EntityType.PIECE, (event) => this.client.pieces.apply(event))
		this.source.on(EntityType.SOURCE_LAYER, (event) => this.client.sourceLayers.apply(event))
		this.source.on(EntityType.OUTPUT_LAYER, (event) => this.client.outputLayers.apply(event))
		this.source.on(EntityType.T_TIMER, (event) => this.client.tTimers.apply(event))
		this.source.on(EntityType.AD_LIB, (event) => this.client.adLibs.apply(event))
		this.source.on(EntityType.PACKAGE, (event) => this.client.packages.apply(event))
		this.source.on(EntityType.NOTIFICATION, (event) => this.client.notifications.apply(event))
		this.source.on(EntityType.AB_SESSION, (event) => this.client.abSessions.apply(event))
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
