export interface ConnectionOptions {
	host: string
	port?: number
	useSSL?: boolean
}

export interface SofieClientOptions {
	restAPI: ConnectionOptions
	lsgAPI: ConnectionOptions
}

// TODO: event here should be typed, but then again this probably also depends in the LSG types we consume
export interface LiveStatusEvent {
	event: string
	reqid?: number
	[key: string]: unknown
}
