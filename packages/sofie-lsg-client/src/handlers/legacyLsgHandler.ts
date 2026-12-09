import { SofieClient } from '../client/index.js'
import { LiveStatusGatewayClient, isLiveStatusEventName } from '../connection/lsgConnection.js'

// TODO: use the LSG types for this somehow. We possibly need to change the LSG types.
export enum LEGACY_LSG_EVENTS {
	PING = 'ping',
	PONG = 'pong',
	HEARTBEAT = 'heartbeat',
	SUBSCRIBE = 'subscribe',
	SUBSCRIPTION_STATUS = 'subscriptionStatus',
	STUDIO = 'studio',
	ACTIVE_PLAYLIST = 'activePlaylist',
	RESOLVED_PLAYLIST = 'resolvedPlaylist',
	ACTIVE_PIECES = 'activePieces',
	SEGMENTS = 'segments',
	AD_LIBS = 'adLibs',
	NOTIFICATIONS = 'notifications',
	BUCKETS = 'buckets',
	RESERVED_PACKAGES = 'packages',
}

export interface ILegacyLsgSubscribable {
	onPong: () => void
	onHeartbeat: () => void
	onSubscriptionStatus: () => void
	onStudio: () => void
	onActivePlaylist: () => void
	onResolvedPlaylist: () => void
	onActivePieces: () => void
	onSegments: () => void
	onAdLibs: () => void
	onNotifications: () => void
	onBuckets: () => void
	onPackages: () => void
}

export interface ILegacyLsgActionable {
	ping: () => void
	subscribe: () => void
}

// eslint-disable-next-line @sofie-automation/require-typed-object-values-and-entries
const LSG_EVENT_VALUES = new Set<string>(Object.values(LEGACY_LSG_EVENTS))

export function isLegacyLSGEvent(event: string): event is LEGACY_LSG_EVENTS {
	return LSG_EVENT_VALUES.has(event)
}

// Subscribes to the topics of the current (monolithic) LSG protocol through the shared connection.
// The socket, the subscriptions on the wire and the message parsing are owned by the LiveStatusGatewayClient.
export class LegacyLSGHandler {
	/** Listeners that re-emit an LSG event on the SofieClient, one per event the client listens to. */
	private readonly forwarders = new Map<LEGACY_LSG_EVENTS, (data: unknown) => void>()

	constructor(
		private readonly client: SofieClient,
		private readonly connection: LiveStatusGatewayClient
	) {
		// Registering this listener subscribes to the topic, and keeps it subscribed for as long as the handler lives.
		this.connection.on('resolvedPlaylist', (data) => this.client.playlists.update(data))
	}

	ensureSubscribed(event: LEGACY_LSG_EVENTS): void {
		if (this.forwarders.has(event) || !isLiveStatusEventName(event)) return

		const forward = (data: unknown) => this.client.emit(event, data)
		this.forwarders.set(event, forward)
		this.connection.on(event, forward)
	}

	maybeUnsubscribe(event: LEGACY_LSG_EVENTS): void {
		const forward = this.forwarders.get(event)
		if (!forward || !isLiveStatusEventName(event)) return

		this.forwarders.delete(event)
		// The connection unsubscribes from the topic once it has no listeners left.
		this.connection.off(event, forward)
	}
}
