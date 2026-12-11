import type {
	ResolvedPart,
	ResolvedPlaylistEvent,
	ResolvedRundown,
	ResolvedSegment,
} from '@sofie-automation/live-status-gateway-api/dist'

// The entities the data sources (the legacy mapper now, the granular LSG later) hand to the registry.
// They are internal: they carry their parent's id, which is never exposed to end consumers.
// Each entity is flat: its children are left out, and the id of its direct parent is added.
// Grandparents aren't stored: they are derived through the parent, so they can't go stale when an entity moves.
// Children don't get id lists: the registry links them to their parent through the parent id.
// Dropped for now, until they get entity types of their own: pieces, sourceLayers/outputLayers and tTimers.

export enum EntityType {
	PLAYLIST = 'playlist',
	RUNDOWN = 'rundown',
	SEGMENT = 'segment',
	PART = 'part',
}

export type PlaylistEntity = Omit<ResolvedPlaylistEvent, 'event' | 'rundowns' | 'tTimers'>

export type RundownEntity = Omit<ResolvedRundown, 'segments'> & {
	playlistId: string
}

export type SegmentEntity = Omit<ResolvedSegment, 'parts' | 'sourceLayers' | 'outputLayers'> & {
	rundownId: string
}

export type PartEntity = Omit<ResolvedPart, 'pieces'> & {
	segmentId: string
}

export interface Entities {
	[EntityType.PLAYLIST]: PlaylistEntity
	[EntityType.RUNDOWN]: RundownEntity
	[EntityType.SEGMENT]: SegmentEntity
	[EntityType.PART]: PartEntity
}
