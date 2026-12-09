import { Configuration, IngestApi, PlaylistsApi } from '@sofie-automation/openapi'
import { ConnectionOptions } from './types.js'

export class RestHandler {
	public readonly playlists: PlaylistsApi
	public readonly ingest: IngestApi

	constructor(private readonly config: ConnectionOptions) {
		const restConfig = new Configuration({
			basePath: this.baseUrl,
		})

		this.playlists = new PlaylistsApi(restConfig)
		this.ingest = new IngestApi(restConfig)
	}

	private get baseUrl(): string {
		const protocol: string = this.config.useSSL ? 'https://' : 'http://'
		const port: number = this.config.port ?? 3000
		return `${protocol}${this.config.host}:${port}/api/v1.0/`
	}

	// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
	async activatePlaylist(playlistId: string) {
		return this.playlists.activate({
			playlistId: playlistId,
			activateRequest: { rehearsal: false },
		})
	}
	// TODO: We need to define all actions we use here. I'm thinking possibly using sub classes to group them. but then it's also very similar  to what we are already doing for this.playlists.activate. We should consider if those could be simplified or not.
}
