import type {
	ActivePlaylistEvent,
	BucketStatus,
	GlobalAdLibStatus,
	NotificationObj,
	OutputLayer,
	PackageInfoStatus,
	PieceStatus,
	PlaylistStatus,
	ResolvedPart,
	ResolvedPiece,
	ResolvedPlaylistEvent,
	ResolvedRundown,
	ResolvedSegment,
	SegmentCountdownType,
	SourceLayer,
	StudioEvent,
	TTimerStatus,
} from '@sofie-automation/live-status-gateway-api/dist'

// The entities the data sources (the legacy mapper now, the granular LSG later) hand to the registry.
// They are internal: they carry their parent's id, which is never exposed to end consumers.
// Each entity is flat: its children are left out, and the id of its direct parent is added.
// Grandparents aren't stored: they are derived through the parent, so they can't go stale when an entity moves.
// Children don't get id lists: the registry links them to their parent through the parent id.
// Pieces, layers, t-timers and the entities of the other LSG topics have no structures yet: sources emit them, but nothing in the registry listens.
// Every LSG topic gets entity types of its own, even where it describes the same thing as another topic (e.g. a segment).
// The structures combine them later: the state of a part can depend on more than one topic.

export enum EntityType {
	PLAYLIST = 'playlist',
	RUNDOWN = 'rundown',
	SEGMENT = 'segment',
	PART = 'part',
	PIECE = 'piece',
	SOURCE_LAYER = 'sourceLayer',
	OUTPUT_LAYER = 'outputLayer',
	T_TIMER = 'tTimer',
	STUDIO = 'studio',
	PLAYLIST_STATUS = 'playlistStatus',
	ACTIVE_PLAYLIST = 'activePlaylist',
	ACTIVE_PIECE = 'activePiece',
	AD_LIB = 'adLib',
	PACKAGE = 'package',
	BUCKET = 'bucket',
	NOTIFICATION = 'notification',
}

export type PlaylistEntity = Omit<ResolvedPlaylistEvent, 'event' | 'rundowns' | 'tTimers'>

export type RundownEntity = Omit<ResolvedRundown, 'segments'> & {
	playlistId: string
}

/**
 * The segment timing of every topic that has it, as one object.
 * Temporary: timing is replaced by t-timer style timing on main.
 */
export type SegmentTiming = ResolvedSegment['timing'] & {
	/** From the segments and activePlaylist topics. */
	expectedDurationMs?: number
	/** From the segments and activePlaylist topics. Default: `part_expected_duration`. */
	countdownType?: SegmentCountdownType
	/** Only while the segment is the current one (from the activePlaylist topic). */
	projectedEndTime?: number
}

/** From the resolvedPlaylist topic; the segments and activePlaylist topics add to its timing. */
export type SegmentEntity = Omit<ResolvedSegment, 'parts' | 'sourceLayers' | 'outputLayers' | 'timing'> & {
	rundownId: string
	timing: SegmentTiming
}

export type PartEntity = Omit<ResolvedPart, 'pieces'> & {
	segmentId: string
}

/** Its AB session assignments stay inside it: they have no id of their own. */
export type PieceEntity = ResolvedPiece & {
	partId: string
}

// The LSG lists the layers per segment, but they belong to the show style: the same layer shows up in many segments.
// So they hang under the playlist, once each. Which layers a segment uses follows from its pieces.
export type SourceLayerEntity = SourceLayer & {
	playlistId: string
}

export type OutputLayerEntity = OutputLayer & {
	playlistId: string
}

/** A t-timer has only an index, so its id is made from the playlist id and that index. */
export type TTimerEntity = TTimerStatus & {
	id: string
	playlistId: string
}

// From the studio topic.
export type StudioEntity = Omit<StudioEvent, 'event' | 'id' | 'playlists'> & {
	id: string
}

/** A playlist of the studio, as the studio topic lists it. */
export type PlaylistStatusEntity = PlaylistStatus & {
	studioId: string
}

// From the activePlaylist topic.
/** The status of the active playlist. Its current part, current segment and next part stay inside it: each is a single, current thing. */
export type ActivePlaylistEntity = Omit<ActivePlaylistEvent, 'event' | 'id'> & {
	id: string
}

// From the activePieces topic.
export type ActivePieceEntity = PieceStatus & {
	playlistId: string
}

// From the adLibs and buckets topics.
/** Where an adLib lives: a part (rundown adLib), the playlist (global adLib) or a bucket. */
export type AdLibParent =
	| { type: EntityType.PART; id: string }
	| { type: EntityType.PLAYLIST; id: string }
	| { type: EntityType.BUCKET; id: string }

/**
 * Rundown, global and bucket adLibs as one type: they only differ in where they live.
 * Its segment isn't stored: it is derived through the part.
 */
export type AdLibEntity = GlobalAdLibStatus & {
	parent: AdLibParent
	/** Only bucket adLibs carry it. */
	externalId?: string
}

// From the packages topic.
/** A package has no id of its own, so its id is made from its piece (or adLib) and its name. */
export type PackageEntity = PackageInfoStatus & {
	id: string
	playlistId: string
}

// From the buckets topic.
export type BucketEntity = Omit<BucketStatus, 'adLibs'>

// From the notifications topic.
export type NotificationEntity = NotificationObj & {
	id: string
}

export interface Entities {
	[EntityType.PLAYLIST]: PlaylistEntity
	[EntityType.RUNDOWN]: RundownEntity
	[EntityType.SEGMENT]: SegmentEntity
	[EntityType.PART]: PartEntity
	[EntityType.PIECE]: PieceEntity
	[EntityType.SOURCE_LAYER]: SourceLayerEntity
	[EntityType.OUTPUT_LAYER]: OutputLayerEntity
	[EntityType.T_TIMER]: TTimerEntity
	[EntityType.STUDIO]: StudioEntity
	[EntityType.PLAYLIST_STATUS]: PlaylistStatusEntity
	[EntityType.ACTIVE_PLAYLIST]: ActivePlaylistEntity
	[EntityType.ACTIVE_PIECE]: ActivePieceEntity
	[EntityType.AD_LIB]: AdLibEntity
	[EntityType.PACKAGE]: PackageEntity
	[EntityType.BUCKET]: BucketEntity
	[EntityType.NOTIFICATION]: NotificationEntity
}
