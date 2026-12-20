import { afterNextRender, Directive, ElementRef, inject, Injector } from "@angular/core"

const INVALID_FIELD = "input.ng-invalid, textarea.ng-invalid, select.ng-invalid"

@Directive({
	selector: "form[appFocusInvalid]",
	standalone: true,
	host: {
		"(submit)": "onSubmit()",
	},
})
export class FocusInvalidDirective {
	private readonly host = inject<ElementRef<HTMLFormElement>>(ElementRef)
	private readonly injector = inject(Injector)

	onSubmit() {
		afterNextRender(
			() => this.host.nativeElement.querySelector<HTMLElement>(INVALID_FIELD)?.focus(),
			{ injector: this.injector }
		)
	}
}
