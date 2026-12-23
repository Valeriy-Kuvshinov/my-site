import {
	afterNextRender,
	DestroyRef,
	Directive,
	inject,
	input,
	linkedSignal,
	ElementRef,
} from "@angular/core"

import { SystemStore } from "@/core/stores/system.store"

import { onFirstScrollEntry } from "@/shared/utilities/scroll-entry.utils"

const DURATION_MS = 1500

@Directive({
	selector: "[appCountUp]",
	standalone: true,
	host: {
		"[textContent]": "display()",
	},
})
export class CountUpDirective {
	readonly appCountUp = input.required<string>()

	private readonly el = inject<ElementRef<HTMLElement>>(ElementRef)
	private readonly destroyRef = inject(DestroyRef)
	private readonly store = inject(SystemStore)

	readonly display = linkedSignal(() => this.appCountUp())

	constructor() {
		afterNextRender(() => {
			const value = this.appCountUp()
			const target = parseInt(value, 10)
			const suffix = value.slice(String(target).length) // "3000+" → "+"

			if (Number.isNaN(target) || this.store.a11yPreferences().pauseMotion) return

			const pending = onFirstScrollEntry(
				this.el.nativeElement,
				this.destroyRef,
				(fromBelow) => {
					if (fromBelow) this.count(target, suffix)
					else this.display.set(value)
				}
			)
			if (pending) this.display.set(`0${suffix}`)
		})
	}

	private count(target: number, suffix: string) {
		let frame = 0
		const start = performance.now()

		const tick = (now: number) => {
			const progress = Math.min((now - start) / DURATION_MS, 1)
			const eased = 1 - (1 - progress) ** 3 // fast start, slows into the final number

			this.display.set(`${Math.round(target * eased)}${suffix}`)

			if (progress < 1) frame = requestAnimationFrame(tick)
		}
		frame = requestAnimationFrame(tick)

		this.destroyRef.onDestroy(() => cancelAnimationFrame(frame))
	}
}
