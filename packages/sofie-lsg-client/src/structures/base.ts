import { proxy } from 'valtio/vanilla'
import EventEmitter from 'eventemitter3'

export abstract class Base<T = any> extends EventEmitter {
	public id!: string
	public readonly client: any

	// TODO: remove disable
	// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
	constructor(client: any) {
		super()
		this.client = client
		// We return a proxy of the instance so that property
		// access is tracked by Valtio automatically.
		return proxy(this)
	}

	/**
	 * Internal method used to apply server updates.
	 * Defined as abstract to force implementation.
	 */
	abstract _patch(data: T): void
}
