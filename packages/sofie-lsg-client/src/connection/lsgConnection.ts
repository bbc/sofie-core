import {
	ActivePiecesEvent,
	ActivePlaylistEvent,
	AdLibsEvent,
	AdLibStatus,
	BucketsEvent,
	GlobalAdLibStatus,
	HeartbeatEvent,
	PackagesEvent,
	PongEvent,
	SegmentsEvent,
	Slash,
	StudioEvent,
	SubscriptionName,
	SubscriptionStatusError,
	SubscriptionStatusSuccess,
} from '@sofie-automation/live-status-gateway-api'
import EventEmitter from 'eventemitter3'
import { ConnectionOptions } from '../handlers/types.js'

const defaultConfig: Required<ConnectionOptions> = {
	host: 'localhost',
	port: 8080,
	useSSL: false,
}

type TopicNamesProp = SubscriptionName | SubscriptionName[]
export type SubscribeEvent = {
	event: 'subscribe' | 'unsubscribe'
	subscription: {
		name: SubscriptionName
	}
	reqid?: number
}

export type LiveStatusEvent = (Slash & { reqid?: number }) | SubscribeEvent

export interface ILiveStatus {
	adLibs: AdLibsEvent
	pong: PongEvent
	heartbeat: HeartbeatEvent
	subscribe: SubscribeEvent
	subscriptionStatus: SubscriptionStatusError | SubscriptionStatusSuccess
	studio: StudioEvent
	activePlaylist: ActivePlaylistEvent
	extendedActivePlaylist: ActivePlaylistEvent
	activePieces: ActivePiecesEvent
	segments: SegmentsEvent
	buckets: BucketsEvent
	packages: PackagesEvent
}
export type LiveStatusHandlers = {
	[K in keyof ILiveStatus]: [NonNullable<ILiveStatus[K]>]
}

export type AdLib = AdLibStatus | GlobalAdLibStatus

export enum LSG_META_EVENTS {
	PING = 'ping',
	PONG = 'pong',
	HEARTBEAT = 'heartbeat',
	SUBSCRIBE = 'subscribe',
	SUBSCRIPTION_STATUS = 'subscriptionStatus',
}

export enum CONNECTION_HEALTH {
	HEALTHY = 'healthy',
	WEAK = 'weak',
	BAD = 'bad',
	CONNECTING = 'connecting',
	DISCONNECTED = 'disconnected',
	IDLE = 'idle',
}

export const HEALTH_THRESHOLDS_IN_SECONDS = {
	HEALTHY: 0,
	WEAK: 1.5,
	BAD: 3,
	DISCONNECTED: -1,
} as const

export class LiveStatusGatewayClient extends EventEmitter<LiveStatusHandlers> {
	private config: ConnectionOptions

	private connection: WebSocket | undefined
	private connected: boolean = false
	private _lastHeartBeat: Date | undefined

	private activeSubscriptions = new Set<SubscriptionName>()

	private reqid: number

	constructor(config?: Partial<ConnectionOptions>) {
		super()

		this.config = {
			host: config?.host ?? defaultConfig.host,
			port: config?.port ?? defaultConfig.port,
			useSSL: config?.useSSL ?? defaultConfig.useSSL,
		}

		this.reqid = 0
	}

	public get canConnect(): boolean {
		return (
			this.connectionHealth === CONNECTION_HEALTH.DISCONNECTED || this.connectionHealth === CONNECTION_HEALTH.IDLE
		)
	}

	public get connectionUrl(): string | undefined {
		return this.connection?.url
	}

	public get lastHeartBeat(): Date | undefined {
		return this._lastHeartBeat
	}

	public get heartBeatAge(): number {
		return this.lastHeartBeat ? (new Date().valueOf() - this.lastHeartBeat.valueOf()) / 1000 : -1
	}

	public get connectionHealth(): CONNECTION_HEALTH {
		if (!this.connection) return CONNECTION_HEALTH.IDLE
		if (!this.connected) return CONNECTION_HEALTH.DISCONNECTED

		const age = this.heartBeatAge

		switch (true) {
			case age === -1:
				return CONNECTION_HEALTH.CONNECTING

			case age >= HEALTH_THRESHOLDS_IN_SECONDS.BAD:
				return CONNECTION_HEALTH.BAD
			case age >= HEALTH_THRESHOLDS_IN_SECONDS.WEAK:
				return CONNECTION_HEALTH.WEAK
			case age >= HEALTH_THRESHOLDS_IN_SECONDS.HEALTHY:
				return CONNECTION_HEALTH.HEALTHY

			default:
				// unexpected and therefore not healthy
				return CONNECTION_HEALTH.BAD
		}
	}

	public async connect(): Promise<void> {
		if (this.connected) return Promise.reject(new Error('Already Connected to the Live Status Gateway'))
		else if (this.connection) this.connection.close()

		const protocol = this.config.useSSL ? 'wss' : 'ws'
		this.connection = new WebSocket(`${protocol}://${this.config.host}:${this.config.port}`)
		const connection = this.connection

		return new Promise((resolve, reject) => {
			const onOpen = () => {
				this.connection?.removeEventListener('error', onError)
				this.handleOpen()
				resolve()
			}

			const onError = (error: Event) => {
				this.connection?.removeEventListener('open', onOpen)
				this.handleClose(error)
				reject(new Error(`Failed to connect to Live Status Gateway`))
			}

			connection.addEventListener('open', onOpen)

			connection.addEventListener('close', onError)

			connection.addEventListener('message', (message) => {
				try {
					// Server heartbeat is only sent if there is no subscription traffic within 1 second
					// because any message delays the heartbeat we treat messages as heartbeat too.
					this._lastHeartBeat = new Date()

					const data = JSON.parse(message.data.toString())
					const eventName = data.event

					if (
						Object.values<LSG_META_EVENTS>(LSG_META_EVENTS).includes(eventName) ||
						Object.values<SubscriptionName>(SubscriptionName).includes(eventName)
					) {
						if (data.event === LSG_META_EVENTS.HEARTBEAT) this.handleHeartbeat()
						this.emit(data.event, data)
					} else {
						console.warn(`LiveStatusEventClient: Received unknown event "${eventName}"`)
						console.warn(data)
					}
				} catch (e) {
					console.error('Failed to parse LSG message', e)
				}
			})

			connection.addEventListener('error', (error) => this.handleClose(error))
		})
	}

	private handleOpen() {
		console.log('LiveStatusEventClient Connected!')
		this.connected = true
		this._lastHeartBeat = new Date()

		// RE-SUBSCRIBE to everything we were listening to before the drop
		for (const subscription of this.activeSubscriptions) {
			this.subscribe(subscription)
		}
	}

	/**
	 * Manually closes the connection to the Live Status Gateway.
	 * The connectionHealth will transition to IDLE.
	 * Note: Event listeners are preserved and will automatically
	 * re-subscribe if connect() is called again.
	 */
	public disconnect(): void {
		if (this.connection) {
			// 1. Close the socket
			this.connection.close()
			// 2. Perform immediate cleanup
			this.handleClose()
		}
	}

	private handleClose(error?: Event) {
		if (error) console.error('LiveStatusEventClient Disconnected: Socket error!', error)
		this.connected = false
		this.connection = undefined
		this._lastHeartBeat = undefined
	}

	private cleanupState() {
		this.connected = false
		this.connection = undefined
		this._lastHeartBeat = undefined
	}

	private handleHeartbeat() {
		this._lastHeartBeat = new Date()
	}

	// Useful for debugging
	// private _subscribeAll(omit?: TopicNamesProp) {
	// 	const omitArray: SubscriptionName[] = Array.isArray(omit) ? omit : omit ? [omit] : ([] as SubscriptionName[])

	// 	;(Object.keys(SubscriptionName) as SubscriptionName[]).forEach((eventType: SubscriptionName) => {
	// 		if (!omitArray.includes(eventType)) {
	// 			this.subscribe(eventType)
	// 		}
	// 	})
	// }

	private subscribe(eventName: TopicNamesProp, reqid?: number) {
		if (Array.isArray(eventName)) for (const e of eventName) this.subscribe(e)
		else {
			this.activeSubscriptions.add(eventName)

			if (this.connected) {
				this.send({
					event: 'subscribe',
					subscription: { name: eventName },
					reqid,
				})
			}
		}
	}

	private unsubscribe(eventName: TopicNamesProp, reqid?: number) {
		if (Array.isArray(eventName)) for (const e of eventName) this.unsubscribe(e)
		else {
			this.activeSubscriptions.delete(eventName)

			if (this.connected) {
				this.send({
					event: 'unsubscribe',
					subscription: { name: eventName },
					reqid,
				})
			}
		}
	}

	private send<T extends LiveStatusEvent>(event: T) {
		if (this.connection && this.connection.readyState === WebSocket.OPEN)
			if (event.reqid !== 0 && !event.reqid) {
				const newEvent = { ...event, reqid: this.reqid++ }
				this.send(newEvent)
			} else this.connection.send(JSON.stringify(event))
		else throw new Error('Cannot send Websocket message! Error: connection does not exist!')
	}

	/**
	 * Registers a listener for the specified event and automatically subscribes via WebSocket
	 * if this is the first listener for the event.
	 *
	 * @param event The event to listen to
	 * @param handler The handler function that receives event data
	 * @returns The current instance (for chaining)
	 */
	public on<K extends keyof LiveStatusHandlers>(event: K, handler: (...args: LiveStatusHandlers[K]) => void): this {
		if (
			this.listenerCount(event) === 0 &&
			// System topics as those are always active, cannot subscribe or unsubscribe.
			// Event handler is still registered.
			Object.values<string>(SubscriptionName).includes(event)
		) {
			this.subscribe(event as SubscriptionName)
		}
		super.on(event, handler)

		return this
	}

	/**
	 * Removes a listener for the specified event and automatically unsubscribes via WebSocket
	 * if this is the only listener for the event
	 *
	 * @param event The event to unsubscribe from
	 * @param handler The handler function that receives event data
	 * @returns The current instance (for chaining)
	 */
	public off<K extends keyof LiveStatusHandlers>(event: K, handler: (...args: LiveStatusHandlers[K]) => void): this {
		super.off(event, handler)
		// We only remove the event handler for system topics as those are always active.
		if (!Object.values<string>(SubscriptionName).includes(event)) return this

		if (this.listenerCount(event) === 0) {
			this.unsubscribe(event as SubscriptionName)
		}

		return this
	}
}
