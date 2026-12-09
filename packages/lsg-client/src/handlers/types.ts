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
}

// TODO: event here should be typed, but then again this probably also depends in the LSG types we consume
export interface LiveStatusEvent {
	event: string
	reqid?: number
	[key: string]: unknown
}
