import { useState, useSyncExternalStore } from 'react'
import { Reaction, compareShallow } from 'mobx'
import type { SofieClient } from '#lsg-client/client/index.js'
import { useSofieClient } from '#lsg-client/react/sofieProvider.js'

/**
 * Selects a value from the client of the nearest SofieProvider, and re-renders only when that value changes.
 * Only the fields the selector reads are watched, so a change anywhere else doesn't run it again.
 * Arrays and plain objects are compared one level deep, so a selector can return a list of structures or the fields a component shows.
 *
 * Structures keep their identity when their fields change.
 * So select the fields you show (e.g. `() => ({ name: part.name, isLive: part.isLive })`), not the structure itself.
 */
export function useSofie<T>(selector: (client: SofieClient) => T): T {
	const client = useSofieClient()
	const [selection] = useState(() => new Selection<T>())
	selection.select = () => selector(client)

	return useSyncExternalStore(selection.subscribe, selection.read, selection.read)
}

/** One component's selection: the reads it watches and the last value it returned. */
class Selection<T> {
	/** The selector of the latest render, so a changed selector (e.g. a new id) is watched from then on. */
	public select: () => T = () => {
		throw new Error('Selection read before its first render')
	}

	/** Watches the reads of the last selector run, while React is subscribed. */
	private reaction: Reaction | undefined
	private current: { value: T } | undefined

	/** Starts watching. Called by React once the component is mounted. */
	public subscribe = (onChange: () => void): (() => void) => {
		this.reaction = new Reaction('useSofie', onChange)
		// Watch what the selector reads right away, in case something changed between render and mount.
		this.read()
		return () => {
			this.reaction?.dispose()
			this.reaction = undefined
		}
	}

	/**
	 * Runs the selector, watching its reads while subscribed.
	 * Returns the previous value while the next one equals it, so React sees the same reference and doesn't re-render.
	 */
	public read = (): T => {
		// track() runs its function synchronously, so the value is set before it is read.
		const run = {} as { value: T }
		if (this.reaction) this.reaction.track(() => (run.value = this.select()))
		else run.value = this.select()

		if (this.current && compareShallow(this.current.value, run.value)) return this.current.value
		this.current = { value: run.value }
		return run.value
	}
}
