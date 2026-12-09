import type {
	ResolvedPart,
	ResolvedPlaylistEvent,
	ResolvedRundown,
	ResolvedSegment,
} from '@sofie-automation/live-status-gateway-api/dist'

// The entities the data sources (the legacy mapper now, the granular LSG later) hand to the registry.
// They are internal: they carry parent ids, which are never exposed to end consumers.
// Each entity is flat: its children are left out, and the ids of its parents are added.
// Children don't get id lists: the registry links them to their parent through these parent ids.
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
	playlistId: string
	rundownId: string
}

export type PartEntity = Omit<ResolvedPart, 'pieces'> & {
	playlistId: string
	rundownId: string
	segmentId: string
}

export interface Entities {
	[EntityType.PLAYLIST]: PlaylistEntity
	[EntityType.RUNDOWN]: RundownEntity
	[EntityType.SEGMENT]: SegmentEntity
	[EntityType.PART]: PartEntity
}
