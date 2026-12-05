import { Directive, ElementRef, inject, input, output, signal } from "@angular/core"

@Directive({
	selector: "[appFileDrop]",
	standalone: true,
	host: {
		"[class.drag-over]": "isDragActive()",
		"(dragover)": "onDragOver($event)",
		"(dragleave)": "onDragLeave($event)",
		"(drop)": "onDrop($event)",
	},
})
export class FileDropDirective {
	private readonly elem = inject(ElementRef<HTMLElement>)

	readonly appFileDropDisabled = input(false)

	readonly appFileDrop = output<File>()

	readonly isDragActive = signal(false)

	onDragOver(event: DragEvent) {
		event.preventDefault()
		event.stopPropagation()

		if (!this.appFileDropDisabled()) this.isDragActive.set(true)
	}

	onDragLeave(event: DragEvent) {
		event.preventDefault()
		event.stopPropagation()

		if (this.elem.nativeElement.contains(event.relatedTarget as Node | null)) return

		this.isDragActive.set(false)
	}

	onDrop(event: DragEvent) {
		event.preventDefault()
		event.stopPropagation()

		this.isDragActive.set(false)

		if (this.appFileDropDisabled()) return

		const file = event.dataTransfer?.files[0]

		if (file) this.appFileDrop.emit(file)
	}
}
