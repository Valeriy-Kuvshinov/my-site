import {
	ChangeDetectionStrategy,
	Component,
	computed,
	inject,
	input,
	output,
	signal,
} from "@angular/core"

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
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<label
			[for]="inputId()"
			class="flex flex-col items-center gap-2 w-full fast-trans"
			[appFileDropDisabled]="isUploading()"
			(appFileDrop)="upload($event)">
			<span class="text-family-bold text-center">{{ statusLabel() }}</span>

			@if (url()) {
				@let size = previewSize();

				<app-image-container
					[src]="url()"
					[alt]="label() + ' preview'"
					[width]="size.width"
					[height]="size.height">
				</app-image-container>
			}
			<!--  -->
			@else {
				<app-svg-icon
					icon="images"
					width="48"
					height="48">
				</app-svg-icon>
			}
		</label>

		<input
			type="file"
			class="sr-only"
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
	readonly url = input("")

	readonly uploaded = output<string>()

	protected readonly ACCEPT_MIME = ACCEPT_MIME

	protected readonly isUploading = signal(false)

	protected readonly statusLabel = computed(() => {
		if (this.isUploading()) return "Uploading..."

		return this.url() ? `Replace ${this.label()}?` : `Upload ${this.label()}`
	})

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
		this.isUploading.set(true)

		try {
			const url = await this.portfolioService.uploadImage(file, this.variant())

			this.uploaded.emit(url)

			this.store.showSuccess("Image Uploaded!", "Remember to save the item.")
		} catch (error) {
			this.store.showError("Upload Failed!", toErrorMessage(error))
		} finally {
			this.isUploading.set(false)
		}
	}
}
