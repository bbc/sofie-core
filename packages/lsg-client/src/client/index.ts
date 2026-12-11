import EventEmitter from 'eventemitter3'
import { LSGHandler, isLSGEvent, LSGEvents } from '#lsg-client/handlers/lsgHandler.js'
import { RestHandler } from '#lsg-client/handlers/restHandler.js'
import { LiveStatusGatewayClient } from '#lsg-client/connection/lsgConnection.js'
import { LegacyLSGHandler } from '#lsg-client/handlers/legacyLsgHandler.js'
import { LegacyMapper } from '#lsg-client/mappers/legacy/legacyMapper.js'
import { PlaylistManager } from '#lsg-client/managers/playlistManager.js'
import { RundownManager } from '#lsg-client/managers/rundownManager.js'
import { SegmentManager } from '#lsg-client/managers/segmentManager.js'
import { PartManager } from '#lsg-client/managers/partManager.js'
import { SofieClientOptions } from '#lsg-client/handlers/types.js'

export class SofieClient extends EventEmitter {
	public readonly playlists: PlaylistManager
	public readonly rundowns: RundownManager
	public readonly segments: SegmentManager
	public readonly parts: PartManager
	public readonly rest: RestHandler
	/** Bumped on every change in any manager. */
	public revision = 0
	/** Whether a change event is already scheduled for this tick. */
	private changeScheduled = false
	/** The single connection to the Live Status Gateway, shared by the LSG handlers. */
	private readonly connection: LiveStatusGatewayClient
	private ws: LSGHandler

	constructor(options: SofieClientOptions) {
		super()
		this.rest = new RestHandler(options.restAPI)
		this.playlists = new PlaylistManager(this)
		this.rundowns = new RundownManager(this)
		this.segments = new SegmentManager(this)
		this.parts = new PartManager(this)
		this.connection = new LiveStatusGatewayClient(options.lsgAPI)
		this.connection.on('connected', () => this.emit('connected'))
		this.connection.on('disconnected', () => this.emit('disconnected'))
		const legacy = new LegacyLSGHandler(this, this.connection)
		this.ws = new LSGHandler(this, this.connection, new LegacyMapper(legacy))

		// After the handlers, so their listeners are registered before the first message arrives.
		this.connect()
	}

	/**
	 * Connects to the Live Status Gateway. Called by the constructor.
	 * After a failed attempt the connection keeps retrying by itself, unless reconnectDelayMs is false.
	 */
	connect(): void {
		console.log(`[LSG] Connecting to the Live Status Gateway`)
		this.connection.connect().catch((e) => console.error('[LSG] Connection attempt failed', e))
	}

	override on(event: string | symbol, listener: (...args: any[]) => void): this {
		if (typeof event === 'string' && isLSGEvent(event)) {
			this.ws.ensureSubscribed(event)
		}
		return super.on(event, listener)
	}

	override off(event: string | symbol, listener: (...args: any[]) => void): this {
		super.off(event, listener)
		if (typeof event === 'string' && isLSGEvent(event) && this.listenerCount(event) === 0) {
			this.ws.maybeUnsubscribe(event)
		}
		return this
	}

	/**
	 * Called by the managers on every change.
	 * Listeners hear about it once per tick, however many entities changed in it (one LSG message changes many).
	 */
	notifyChange(): void {
		this.revision++
		if (this.changeScheduled) return

		this.changeScheduled = true
		queueMicrotask(() => {
			this.changeScheduled = false
			this.emit('change')
		})
	}

	/** Calls the listener after every tick in which anything in the registry changed. */
	onChange(listener: () => void): () => void {
		// eventemitter3's off() removes every copy of a function, so each registration gets its own wrapper.
		const wrapped = () => listener()
		this.on('change', wrapped)
		return () => this.off('change', wrapped)
	}

	/** Disconnects from the Live Status Gateway and stops reconnecting, until connect() is called again. */
	disconnect(): void {
		this.connection.disconnect()
	}
}

export { LSGEvents }
