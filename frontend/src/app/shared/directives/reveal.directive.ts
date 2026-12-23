import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from "@angular/core"

import { onFirstScrollEntry } from "@/shared/utilities/scroll-entry.utils"

@Directive({
	selector: "[appReveal]",
	standalone: true,
})
export class RevealDirective {
	private readonly el = inject<ElementRef<HTMLElement>>(ElementRef)
	private readonly destroyRef = inject(DestroyRef)

	constructor() {
		afterNextRender(() => {
			const node = this.el.nativeElement

			const pending = onFirstScrollEntry(node, this.destroyRef, (fromBelow) => {
				node.classList.remove("reveal-pending")

				if (fromBelow && !node.contains(document.activeElement)) {
					node.classList.add("reveal-in")
				}
			})
			if (pending) node.classList.add("reveal-pending")
		})
	}
}
