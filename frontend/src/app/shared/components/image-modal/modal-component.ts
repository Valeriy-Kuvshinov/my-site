import {
	Component,
	ChangeDetectionStrategy,
	inject,
	ViewChild,
	ElementRef,
	effect,
	computed,
	signal,
	DOCUMENT,
} from "@angular/core"

import { cloudinaryLoader } from "@/core/providers/cloudinary-loader"

import { SystemStore } from "@/core/stores/system.store"

import { FocusTrapDirective } from "@/shared/directives/focus-trap.directive"

import { SvgIconComponent } from "../icon/icon.component"

const MODAL_ID = "image-modal"

export interface ImageModalPayload {
	src: string
	focusX?: number
}

@Component({
	selector: "app-image-modal",
	standalone: true,
	imports: [SvgIconComponent, FocusTrapDirective],
	templateUrl: "./modal.html",
	styleUrl: "./modal.css",
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		"[style.display]": 'isOpen() ? "contents" : "none"',
	},
})
export class ImageModalComponent {
	private readonly store = inject(SystemStore)
	private readonly document = inject(DOCUMENT)

	@ViewChild("closeBtn") closeBtnRef?: ElementRef<HTMLButtonElement>
	@ViewChild("scrollerRef") scrollerRef?: ElementRef<HTMLDivElement>

	protected readonly isOpen = computed(() => this.store.activeModals().includes(MODAL_ID))

	private readonly payload = computed(
		() => this.store.getModalValue<ImageModalPayload>(MODAL_ID) ?? null
	)

	protected readonly imageSrc = computed(() => {
		const src = this.payload()?.src

		return src ? cloudinaryLoader({ src, width: 2000 }) : null
	})

	protected readonly isWide = signal(false)
	protected readonly canPan = signal(false)
	protected readonly isLoaded = signal(false)

	protected readonly panLabel = $localize`:@@image_modal.scroll.aria:Image, scroll sideways to see all of it`

	private resizeObserver?: ResizeObserver

	constructor() {
		effect((onCleanup) => {
			if (!this.isOpen()) return

			const opener = this.document.activeElement as HTMLElement | null

			const timer = setTimeout(() => {
				this.closeBtnRef?.nativeElement.focus()

				const scroller = this.scrollerRef?.nativeElement

				if (scroller) {
					this.resizeObserver = new ResizeObserver(() => this.updatePan())
					this.resizeObserver.observe(scroller)
				}
			}, 10)

			onCleanup(() => {
				clearTimeout(timer)
				this.cleanup()
				opener?.focus()
			})
		})
	}

	protected onImageLoad(img: HTMLImageElement) {
		this.isWide.set(img.naturalWidth > img.naturalHeight)
		this.isLoaded.set(true)
	}

	private updatePan() {
		const el = this.scrollerRef?.nativeElement

		if (!el) return

		const overflow = el.scrollWidth - el.clientWidth
		const pannable = overflow > 1

		if (pannable && !this.canPan()) el.scrollLeft = overflow * (this.payload()?.focusX ?? 0.5)

		this.canPan.set(pannable)
	}

	private cleanup() {
		this.resizeObserver?.disconnect()
		this.resizeObserver = undefined
		this.isWide.set(false)
		this.canPan.set(false)
		this.isLoaded.set(false)
	}

	closeImageModal() {
		this.store.closeModal(MODAL_ID)
	}
}
