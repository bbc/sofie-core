import { useCallback, useRef, useState, useSyncExternalStore } from 'react'
import type { SofieClient } from '#lsg-client/client/index.js'
import { useSofieClient } from '#lsg-client/react/sofieProvider.js'

/**
 * Selects a value from the client of the nearest SofieProvider, and re-renders only when that value changes.
 * The selector runs again after every tick in which anything in the registry changed.
 * Arrays and plain objects are compared one level deep, so a selector can return a list of structures or the fields a component shows.
 *
 * Structures keep their identity when their fields change.
 * So select the fields you show (e.g. `() => ({ name: part.name, isLive: part.isLive })`), not the structure itself.
 */
export function useSofie<T>(selector: (client: SofieClient) => T): T {
	const client = useSofieClient()
	const selectorRef = useRef(selector)
	selectorRef.current = selector
	const [selection] = useState(() => new Selection<T>())

	const subscribe = useCallback((onChange: () => void) => client.onChange(onChange), [client])
	const getSnapshot = (): T => selection.keep(selectorRef.current(client))

	return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

/** The last value a selector returned. */
class Selection<T> {
	private current: { value: T } | undefined

	/** Returns the previous value while the next one equals it, so React sees the same reference and doesn't re-render. */
	keep(next: T): T {
		if (this.current && this.equals(this.current.value, next)) return this.current.value

		this.current = { value: next }
		return next
	}

	/** Same value, or arrays with the same items in the same order, or plain objects with the same keys and values. */
	private equals(a: unknown, b: unknown): boolean {
		if (Object.is(a, b)) return true

		if (Array.isArray(a) && Array.isArray(b)) {
			return a.length === b.length && a.every((item, index) => Object.is(item, b[index]))
		}

		if (this.isPlainObject(a) && this.isPlainObject(b)) {
			const keys = Object.keys(a)
			return keys.length === Object.keys(b).length && keys.every((key) => Object.is(a[key], b[key]))
		}

		return false
	}

	private isPlainObject(value: unknown): value is Record<string, unknown> {
		return typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype
	}
}
