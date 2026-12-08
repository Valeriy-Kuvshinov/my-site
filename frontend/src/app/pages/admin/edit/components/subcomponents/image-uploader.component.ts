import { Component, computed, inject, input, signal } from "@angular/core"
import { FormControl } from "@angular/forms"

import { ImageVariant } from "@/shared/interfaces/portfolio"
import { FileRules, validateFile } from "@/shared/utilities/file.utils"
import { toErrorMessage } from "@/shared/utilities/error.utils"

import { SystemStore } from "@/core/stores/system.store"

import { PortfolioService } from "@/core/services/api/portfolio/portfolio.service"

import { FileDropDirective } from "@/shared/directives/file-drop.directive"
import { ImageContainerComponent } from "@/shared/components/general/image-container.component"
import { SvgIconComponent } from "@/shared/components/icon/icon.component"

const IMAGE_RULES: FileRules = {
	maxSizeMB: 5,
	allowedTypes: ["image/avif", "image/png", "image/jpeg", "image/webp", "image/gif"],
	formatErrorMessage: "Only AVIF, PNG, JPEG, WEBP and GIF are allowed!",
}

const ACCEPT_MIME = IMAGE_RULES.allowedTypes.join(", ")

@Component({
	selector: "app-image-uploader",
	standalone: true,
	imports: [FileDropDirective, ImageContainerComponent, SvgIconComponent],
	template: `
		<label
			[for]="inputId()"
			class="flex flex-col full-center w-full cursor-pointer fast-trans"
			[appFileDropDisabled]="isUploading()"
			(appFileDrop)="upload($event)">
			<span class="text-family-bold text-center w-full fast-trans">{{ statusLabel() }}</span>

			@if (control().value) {
				@let size = previewSize();

				<app-image-container
					[src]="control().value"
					[alt]="label() + ' preview'"
					[width]="size.width"
					[height]="size.height"
					objectFit="contain" />
			}
			<!--  -->
			@else {
				<app-svg-icon
					icon="images"
					width="48"
					height="48" />
			}
		</label>

		<input
			type="file"
			class="sr-only w-h-0"
			[id]="inputId()"
			[accept]="ACCEPT_MIME"
			[disabled]="isUploading()"
			(change)="onInputChange($event)" />
	`,
	styleUrl: "./image-uploader.css",
	host: {
		class: "image-uploader grid gap-2 h-fit",
		"[class.uploading]": "isUploading()",
	},
})
export class ImageUploaderComponent {
	private readonly store = inject(SystemStore)
	private readonly portfolioService = inject(PortfolioService)

	readonly inputId = input.required<string>()
	readonly label = input.required<string>()
	readonly variant = input.required<ImageVariant>()
	readonly control = input.required<FormControl<string>>()

	protected readonly ACCEPT_MIME = ACCEPT_MIME

	protected readonly isUploading = signal(false)

	protected statusLabel(): string {
		if (this.isUploading()) return "Uploading..."

		return this.control().value ? `Replace ${this.label()}?` : `Upload ${this.label()}`
	}

	protected readonly previewSize = computed(() =>
		this.variant() === "mobile" ? { width: 300, height: 400 } : { width: 400, height: 300 }
	)

	onInputChange(event: Event) {
		const fileInput = event.target as HTMLInputElement
		const file = fileInput.files?.[0]

		fileInput.value = ""

		if (file) this.upload(file)
	}

	async upload(file: File) {
		if (this.isUploading()) return

		const error = validateFile(file, IMAGE_RULES)

		if (error) {
			this.store.showError(error.title, error.message)
			return
		}
		const control = this.control()

		this.isUploading.set(true)
		control.markAsPending()

		try {
			const url = await this.portfolioService.uploadImage(file, this.variant())

			control.setValue(url)
			control.markAsTouched()
			control.markAsDirty()

			this.store.showSuccess("Image Uploaded!", "Remember to save the item.")
		} catch (error) {
			control.updateValueAndValidity()

			this.store.showError("Upload Failed!", toErrorMessage(error))
		} finally {
			this.isUploading.set(false)
		}
	}
}
