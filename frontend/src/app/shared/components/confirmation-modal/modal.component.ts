import {
	ChangeDetectionStrategy,
	Component,
	ElementRef,
	HostListener,
	ViewChild,
	computed,
	effect,
	inject,
} from "@angular/core"

import { SystemStore } from "@/core/stores/system.store"

import { ClickOutsideDirective } from "@/shared/directives/click-outside.directive"
import { FocusTrapDirective } from "@/shared/directives/focus-trap.directive"

import { SvgIconComponent } from "../icon/icon.component"

const MODAL_ID = "confirmation-modal"

@Component({
	selector: "app-confirmation-modal",
	standalone: true,
	imports: [SvgIconComponent, ClickOutsideDirective, FocusTrapDirective],
	templateUrl: "./modal.html",
	styleUrl: "./modal.css",
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		"[style.display]": 'isOpen() ? "contents" : "none"',
	},
})
export class ConfirmationModalComponent {
	private readonly store = inject(SystemStore)

	@ViewChild("cancelBtn") cancelBtnRef?: ElementRef<HTMLButtonElement>

	protected readonly isOpen = computed(() => this.store.activeModals().includes(MODAL_ID))

	protected readonly message = computed(() => this.store.getModalValue<string>(MODAL_ID) ?? "")

	private readonly action = computed(() => this.store.modalFunctions()[MODAL_ID])

	constructor() {
		effect(() => {
			// Start on Cancel, so pressing Enter never deletes by accident
			if (this.isOpen()) setTimeout(() => this.cancelBtnRef?.nativeElement.focus(), 10)
		})
	}

	close() {
		this.store.closeModal(MODAL_ID)
	}

	confirm() {
		const action = this.action()

		this.close()

		action?.()
	}

	@HostListener("window:keydown.escape")
	onEscape() {
		if (this.isOpen()) this.close()
	}
}
