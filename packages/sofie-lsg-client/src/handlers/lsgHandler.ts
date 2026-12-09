import type { ResolvedPlaylistEvent } from '@sofie-automation/live-status-gateway-api/dist'
import { SofieClient } from '../client/index.js'
import type { ConnectionOptions, LiveStatusEvent } from './types.js'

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

interface _lsgSubscribable {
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
export class LSGHandler {
	private socket: WebSocket | null = null
	private connected = false
	private lastHeartbeat: Date | undefined
	private reqid = 0
	private intentionalDisconnect = false
	private reconnectTimeout: ReturnType<typeof setTimeout> | null = null
	private readonly subscriptions = new Set<LSGEvents>()
	constructor(
		private readonly client: SofieClient,
		private readonly config: ConnectionOptions
	) {
		this.subscriptions.add(LSGEvents.RESOLVED_PLAYLIST)
		this.connect()
	}

	get isConnected(): boolean {
		return this.connected
	}

	get lastHeartBeat(): Date | undefined {
		return this.lastHeartbeat
	}

	get socketUrl(): string {
		const protocol: string = this.config.useSSL ? 'wss://' : 'ws://'
		const port: number = this.config.port ?? 8080
		return `${protocol}${this.config.host}:${port}`
	}

	connect(): void {
		if (this.intentionalDisconnect) return

		if (this.socket) {
			this.socket.close()
			this.socket = null
		}

		const socketUrl = this.socketUrl
		console.log(`[LSG] Connecting to ${socketUrl}`)
		this.socket = new WebSocket(socketUrl)

		this.socket.addEventListener('open', () => this.handleOpen())
		this.socket.addEventListener('message', (message) => this.handleMessage(message))
		this.socket.addEventListener('close', () => this.handleClose())
		this.socket.addEventListener('error', (error) => {
			console.error('[LSG] WebSocket error', error)
		})
	}

	disconnect(): void {
		this.intentionalDisconnect = true
		if (this.reconnectTimeout) {
			clearTimeout(this.reconnectTimeout)
			this.reconnectTimeout = null
		}
		this.connected = false
		this.socket?.close()
		this.socket = null
		this.client.emit('disconnected')
	}

	ensureSubscribed(event: LSGEvents): void {
		if (this.subscriptions.has(event)) return
		this.subscriptions.add(event)
		if (this.connected) {
			this.subscribe(event)
		}
	}

	maybeUnsubscribe(event: LSGEvents): void {
		if (event === LSGEvents.RESOLVED_PLAYLIST) return
		if (!this.subscriptions.has(event)) return
		this.subscriptions.delete(event)
		if (this.connected) {
			this.unsubscribe(event)
		}
	}

	private handleOpen(): void {
		this.connected = true
		this.lastHeartbeat = undefined
		console.log('[LSG] Connected to WebSocket')
		this.client.emit('connected')

		for (const event of this.subscriptions) {
			this.subscribe(event)
		}
	}

	private handleClose(): void {
		const wasConnected = this.connected
		this.connected = false
		this.lastHeartbeat = new Date(Date.now() - 60_000)

		if (wasConnected) {
			console.log('[LSG] Disconnected from WebSocket')
			this.client.emit('disconnected')
		}

		if (!this.intentionalDisconnect) {
			this.reconnectTimeout = setTimeout(() => this.connect(), 3000)
		}
	}

	private handleMessage(message: MessageEvent): void {
		try {
			const data = JSON.parse(String(message.data)) as LiveStatusEvent

			if (!isLSGEvent(data.event)) {
				console.warn(`[LSG] Received unknown event "${data.event}"`, data)
				return
			}

			if (data.event === LSGEvents.HEARTBEAT) {
				this.lastHeartbeat = new Date()
			}

			this.dispatch(data)
			this.client.emit(data.event, data)
		} catch (e) {
			console.error('[LSG] Failed to parse WS message', e)
		}
	}

	private dispatch(data: LiveStatusEvent): void {
		switch (data.event) {
			// eslint-disable-next-line @typescript-eslint/no-unsafe-enum-comparison
			case LSGEvents.RESOLVED_PLAYLIST:
				// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
				this.client.playlists.update(data as unknown as ResolvedPlaylistEvent)
				break
			default:
				break
		}
	}

	private subscribe(eventName: LSGEvents): void {
		this.send({
			event: 'subscribe',
			subscription: { name: eventName },
		})
	}

	private unsubscribe(eventName: LSGEvents): void {
		this.send({
			event: 'unsubscribe',
			subscription: { name: eventName },
		})
	}

	private send(event: { event: string; reqid?: number; [key: string]: unknown }): void {
		if (!this.socket || !this.connected) {
			throw new Error('[LSG] Cannot send WebSocket message: not connected')
		}

		if (event.reqid !== 0 && !event.reqid) {
			this.send({ ...event, reqid: this.reqid++ })
			return
		}

		this.socket.send(JSON.stringify(event))
	}
}
