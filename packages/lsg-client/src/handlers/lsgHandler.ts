import { SofieClient } from '#lsg-client/client/index.js'
import { LiveStatusGatewayClient, isLiveStatusEventName } from '#lsg-client/connection/lsgConnection.js'
import type { Unsubscribe } from '#lsg-client/contracts/eventSource.js'
import { EntityType } from '#lsg-client/contracts/entities.js'
import type { GranularEvents, IGranularSource } from '#lsg-client/contracts/granularSource.js'

export enum LSGEvents {
	PLAYLIST = EntityType.PLAYLIST,
	RUNDOWN = EntityType.RUNDOWN,
	SEGMENT = EntityType.SEGMENT,
	PART = EntityType.PART,
	PIECE = EntityType.PIECE,
	SOURCE_LAYER = EntityType.SOURCE_LAYER,
	OUTPUT_LAYER = EntityType.OUTPUT_LAYER,
	AB_SESSION = EntityType.AB_SESSION,
	T_TIMER = EntityType.T_TIMER,
	RESOLVED_PLAYLIST = 'resolvedPlaylist',
	HEARTBEAT = 'heartbeat',
}

// eslint-disable-next-line @sofie-automation/require-typed-object-values-and-entries
const LSG_EVENT_VALUES = new Set<string>(Object.values(LSGEvents))

export function isLSGEvent(event: string): event is LSGEvents {
	return LSG_EVENT_VALUES.has(event)
}

// LSG handler takes topic updates from the provider (separated due to the current monolithic updates so only that layer has to change as the LSG gets support for gradual updates eventually)
// The socket itself, the topic subscriptions and the message parsing are owned by the LiveStatusGatewayClient.
// This class feeds the registry managers.
export class LSGHandler {
	/** Unsubscribe functions of the listeners that re-emit an LSG event on the SofieClient, one per event the client listens to. */
	private readonly forwarders = new Map<LSGEvents, Unsubscribe>()
	/** The manager that takes each entity type's events. */
	private readonly managers: {
		[K in EntityType]: {
			apply(event: GranularEvents[K][0]): void
			readonly parents: readonly unknown[]
			trackWhileObserved(start: () => Unsubscribe, untrackDelayMs: number): void
		}
	}
	/** The entity types fed into their managers, with how many callers track each. */
	private readonly tracked = new Map<EntityType, { callers: number; stop: Unsubscribe }>()

	constructor(
		private readonly client: SofieClient,
		private readonly connection: LiveStatusGatewayClient,
		private readonly source: IGranularSource,
		/** The entity types tracked from the start, for as long as the client lives. */
		alwaysTracked: 'all' | readonly EntityType[],
		/** How long the other types stay tracked after the last reaction stopped reading them. */
		untrackDelayMs: number
	) {
		this.managers = {
			[EntityType.STUDIO]: client.studios,
			[EntityType.BUCKET]: client.buckets,
			[EntityType.PLAYLIST]: client.playlists,
			[EntityType.RUNDOWN]: client.rundowns,
			[EntityType.SEGMENT]: client.segments,
			[EntityType.PART]: client.parts,
			[EntityType.PIECE]: client.pieces,
			[EntityType.SOURCE_LAYER]: client.sourceLayers,
			[EntityType.OUTPUT_LAYER]: client.outputLayers,
			[EntityType.T_TIMER]: client.tTimers,
			[EntityType.AD_LIB]: client.adLibs,
			[EntityType.PACKAGE]: client.packages,
			[EntityType.NOTIFICATION]: client.notifications,
			[EntityType.AB_SESSION]: client.abSessions,
		}

		const types = alwaysTracked === 'all' ? Object.values<EntityType>(EntityType) : alwaysTracked
		for (const type of types) this.track(type)

		for (const type of Object.values<EntityType>(EntityType)) {
			this.managers[type].trackWhileObserved(() => this.track(type), untrackDelayMs)
		}
	}

	/**
	 * Feeds the source's events of one entity type into its manager, until every caller has stopped.
	 * The source gets one listener per type however many callers track it, so no event is applied twice.
	 * The types its parents can be of are tracked along with it: the registry holds an entity back until its parent is cached.
	 */
	track<K extends EntityType>(type: K): Unsubscribe {
		let tracked = this.tracked.get(type)
		if (!tracked) {
			const manager = this.managers[type]
			// Parents first, so the entities of this type find their parent cached when they arrive.
			const ancestors = Object.values<EntityType>(EntityType)
				.filter((other) => manager.parents.includes(this.managers[other]))
				.map((parentType) => this.track(parentType))
			const stopOwn = this.source.on(type, (...[event]: GranularEvents[K]) => manager.apply(event))
			const stop = () => {
				stopOwn()
				for (const stopAncestor of ancestors) stopAncestor()
			}
			tracked = { callers: 0, stop }
			this.tracked.set(type, tracked)
		}
		tracked.callers++

		let active = true
		return () => {
			if (!active || !tracked) return
			active = false
			tracked.callers--
			if (tracked.callers > 0) return
			tracked.stop()
			this.tracked.delete(type)
		}
	}

	ensureSubscribed(event: LSGEvents): void {
		if (this.forwarders.has(event)) return

		// The per-entity topics are not served by the Live Status Gateway yet.
		if (!isLiveStatusEventName(event)) return

		this.forwarders.set(
			event,
			this.connection.on(event, (data: unknown) => this.client.emit(event, data))
		)
	}

	maybeUnsubscribe(event: LSGEvents): void {
		const unsubscribe = this.forwarders.get(event)
		if (!unsubscribe) return

		this.forwarders.delete(event)
		unsubscribe()
	}
}
