import { DOCUMENT, Directive, ElementRef, HostListener, Input, inject } from "@angular/core"

const FOCUS_SELECTORS =
	'a[href], button, input:not([type="hidden"]), select, textarea, iframe, [contenteditable="true"], [tabindex]'

function isBefore(a: Node, b: Node): boolean {
	return Boolean(b.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_PRECEDING)
}

@Directive({
	selector: "[appFocusTrap]",
	standalone: true,
})
export class FocusTrapDirective {
	private readonly elem = inject<ElementRef<HTMLElement>>(ElementRef)
	private readonly document = inject(DOCUMENT)

	@Input() appFocusTrap = true

	@HostListener("keydown", ["$event"])
	onKeyDown(event: KeyboardEvent): void {
		if (!this.appFocusTrap || event.key !== "Tab") return

		const focusables = this.getFocusables()

		if (focusables.length === 0) {
			event.preventDefault()
			return
		}
		const first = focusables[0]
		const last = focusables[focusables.length - 1]
		const active = this.document.activeElement

		if (!active) return

		if (event.shiftKey && (active === first || isBefore(active, first))) {
			event.preventDefault()
			last.focus()
		} else if (!event.shiftKey && (active === last || isBefore(last, active))) {
			event.preventDefault()
			first.focus()
		}
	}

	private getFocusables(): HTMLElement[] {
		const nodes = this.elem.nativeElement.querySelectorAll<HTMLElement>(FOCUS_SELECTORS)

		return Array.from(nodes).filter(
			(node) =>
				node.tabIndex >= 0 &&
				!node.matches(":disabled") &&
				!node.closest("[inert]") &&
				node.getClientRects().length > 0 &&
				getComputedStyle(node).visibility !== "hidden"
		)
	}
}
