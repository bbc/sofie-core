import { SofieClient } from '../client/index.js'
import { LiveStatusGatewayClient, isLiveStatusEventName } from '../connection/lsgConnection.js'
import type { ConnectionOptions } from './types.js'

// TODO: use the LSG types for this somehow. We possibly need to change the LSG types.
export enum LSGEvents {
	PLAYLIST = 'playlist',
	RUNDOWN = 'rundown',
	SEGMENT = 'segment',
	PART = 'part',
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
// This class decides when to reconnect and feeds the registry managers.
export class LSGHandler {
	private readonly connection: LiveStatusGatewayClient
	private intentionalDisconnect = false
	private reconnectTimeout: ReturnType<typeof setTimeout> | null = null
	/** Listeners that re-emit an LSG event on the SofieClient, one per event the client listens to. */
	private readonly forwarders = new Map<LSGEvents, (data: unknown) => void>()

	constructor(
		private readonly client: SofieClient,
		config: ConnectionOptions
	) {
		this.connection = new LiveStatusGatewayClient(config)

		this.connection.on('connected', () => this.client.emit('connected'))
		this.connection.on('disconnected', () => {
			this.client.emit('disconnected')
			this.scheduleReconnect()
		})

		// Registering this listener subscribes to the topic, and keeps it subscribed for as long as the handler lives.
		this.connection.on('resolvedPlaylist', (data) => this.client.playlists.update(data))

		this.connect()
	}

	get isConnected(): boolean {
		return this.connection.isConnected
	}

	get lastHeartBeat(): Date | undefined {
		return this.connection.lastHeartBeat
	}

	connect(): void {
		if (this.intentionalDisconnect) return

		console.log(`[LSG] Connecting to the Live Status Gateway`)
		this.connection.connect().catch((e) => {
			console.error('[LSG] Connection attempt failed', e)
			this.scheduleReconnect()
		})
	}

	disconnect(): void {
		this.intentionalDisconnect = true
		if (this.reconnectTimeout) {
			clearTimeout(this.reconnectTimeout)
			this.reconnectTimeout = null
		}
		this.connection.disconnect()
	}

	ensureSubscribed(event: LSGEvents): void {
		if (this.forwarders.has(event)) return

		// The per-entity topics are not served by the Live Status Gateway yet.
		if (!isLiveStatusEventName(event)) return

		const forward = (data: unknown) => this.client.emit(event, data)
		this.forwarders.set(event, forward)
		this.connection.on(event, forward)
	}

	maybeUnsubscribe(event: LSGEvents): void {
		const forward = this.forwarders.get(event)
		if (!forward || !isLiveStatusEventName(event)) return

		this.forwarders.delete(event)
		// The connection unsubscribes from the topic once it has no listeners left.
		this.connection.off(event, forward)
	}

	private scheduleReconnect(): void {
		if (this.intentionalDisconnect || this.reconnectTimeout) return

		this.reconnectTimeout = setTimeout(() => {
			this.reconnectTimeout = null
			this.connect()
		}, 3000)
	}
}
