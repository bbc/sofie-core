import EventEmitter from 'eventemitter3'
import { LSGHandler, isLSGEvent, LSGEvents } from '../handlers/lsgHandler.js'
import { RestHandler } from '../handlers/restHandler.js'
import { LiveStatusGatewayClient } from '../connection/lsgConnection.js'
import { PlaylistManager } from '../managers/playlistManager.js'
import { SegmentManager } from '../managers/segmentManager.js'
import { PartManager } from '../managers/partManager.js'
import { SofieClientOptions } from '../handlers/types.js'

export class SofieClient extends EventEmitter {
	public readonly playlists: PlaylistManager
	public readonly segments: SegmentManager
	public readonly parts: PartManager
	public readonly rest: RestHandler
	/** The single connection to the Live Status Gateway, shared by the LSG handlers. */
	private readonly connection: LiveStatusGatewayClient
	private ws: LSGHandler

	constructor(options: SofieClientOptions) {
		super()
		this.rest = new RestHandler(options.restAPI)
		this.playlists = new PlaylistManager(this)
		this.segments = new SegmentManager(this)
		this.parts = new PartManager(this)
		this.connection = new LiveStatusGatewayClient(options.lsgAPI)
		this.ws = new LSGHandler(this, this.connection)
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

	disconnect(): void {
		this.ws.disconnect()
	}
}

export { LSGEvents }
