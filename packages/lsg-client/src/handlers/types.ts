import type { EntityType } from '#lsg-client/contracts/entities.js'

export interface ConnectionOptions {
	host: string
	port?: number
	useSSL?: boolean
}

export interface LsgConnectionOptions extends ConnectionOptions {
	/**
	 * How long to wait before reconnecting after the connection is lost or a connection attempt fails.
	 * Set to false to never reconnect automatically.
	 * Default: 3000
	 */
	reconnectDelayMs?: number | false
}

export interface SofieClientOptions {
	restAPI: ConnectionOptions
	lsgAPI: LsgConnectionOptions
	/**
	 * The entity types the client keeps cached from the start, so plain reads of them always find their data.
	 * Other types are only fetched while something observes them (useSofie, client.watch).
	 * A type's ancestors are tracked along with it, so its entities are never held back waiting for a parent.
	 * Default: 'all'
	 */
	track?: 'all' | readonly EntityType[]
	/**
	 * How long a type that isn't in track stays fetched after the last reaction stopped reading it.
	 * Keeps a remount or a route switch from dropping the data and fetching it again.
	 * Default: 5000
	 */
	untrackDelayMs?: number
}

// TODO: event here should be typed, but then again this probably also depends in the LSG types we consume
export interface LiveStatusEvent {
	event: string
	reqid?: number
	[key: string]: unknown
}
