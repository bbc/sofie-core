import EventEmitter from 'eventemitter3'
import { AnnotationsMap, makeObservable, observableRef } from 'mobx'

export abstract class Base<T = any> extends EventEmitter {
	public id!: string
	public readonly client: any

	// TODO: remove disable
	// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
	constructor(client: any) {
		super()
		this.client = client
	}

	/**
	 * Makes the structure's data fields observable, so reads of them can be tracked.
	 * Called at the end of every subclass constructor: class fields only exist once the subclass constructor runs.
	 * Each field is observed by reference, because _patch replaces values instead of changing them in place.
	 */
	protected observeFields(): void {
		const annotations: Record<string, typeof observableRef> = {}
		for (const key of Object.keys(this)) {
			// The client and eventemitter3's internals (_events, _eventsCount) aren't data.
			if (key === 'client' || key.startsWith('_')) continue
			annotations[key] = observableRef
		}
		makeObservable(this, annotations as AnnotationsMap<this, never>)
	}

	/**
	 * Internal method used to apply server updates.
	 * Defined as abstract to force implementation.
	 */
	abstract _patch(data: T): void
}
