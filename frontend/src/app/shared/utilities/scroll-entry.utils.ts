import { DestroyRef } from "@angular/core"

/**
 * Calls onEnter once, the first time node scrolls into view after load.
 * Returns false and does nothing if node is already on screen or above it.
 */
export function onFirstScrollEntry(
	node: HTMLElement,
	destroyRef: DestroyRef,
	onEnter: (fromBelow: boolean) => void
): boolean {
	if (node.getBoundingClientRect().top < window.innerHeight) return false

	const observer = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return

			observer.disconnect()
			onEnter(entry.boundingClientRect.top > 0)
		},
		{ rootMargin: "0px 0px -10% 0px" }
	)
	observer.observe(node)

	destroyRef.onDestroy(() => observer.disconnect())

	return true
}
