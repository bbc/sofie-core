import { useSnapshot } from 'valtio/react'

/**
 * Returns a reactive snapshot of an SDK object's data properties.
 * Functions are excluded automatically by Valtio.
 *
 * Do not destructure the return value — access properties via `state.foo`.
 */
// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
export function useLiveState<T extends object>(target: T) {
	return useSnapshot(target)
}
