import { ImageLoaderConfig, IMAGE_LOADER, CommonModule, NgOptimizedImage } from "@angular/common"
import { Provider, Component, OnInit, Input, output, signal, booleanAttribute } from "@angular/core"

import { SvgIconComponent } from "../icon/icon.component"

function cloudinaryLoader(config: ImageLoaderConfig): string {
	const { src, width } = config

	if (!src.includes("res.cloudinary.com")) return src

	const params = ["f_auto", "q_auto:best"]

	if (width) {
		params.push(`c_limit`)
		params.push(`w_${width}`)
	}
	const splitPoint = "/upload/"
	const parts = src.split(splitPoint)

	if (parts.length < 2) return src

	return `${parts[0]}${splitPoint}${params.join(",")}/${parts[1]}`
}

const CustomImageLoaderProvider: Provider = {
	provide: IMAGE_LOADER,
	useValue: cloudinaryLoader,
}

@Component({
	selector: "app-image-container",
	standalone: true,
	imports: [CommonModule, NgOptimizedImage, SvgIconComponent],
	providers: [CustomImageLoaderProvider],
	template: `
		@if (useFill) {
			<img
				[ngSrc]="src"
				[alt]="alt"
				fill
				[priority]="priority"
				[sizes]="sizes"
				class="w-h-full"
				[style.object-fit]="objectFit"
				[class.fast-trans]="!disableFade"
				[class.hide]="!isLoaded()"
				(load)="onLoad()" />
		}
		<!--  -->
		@else {
			<img
				[ngSrc]="src"
				[alt]="alt"
				[width]="width!"
				[height]="height!"
				[priority]="priority"
				class="w-h-full"
				[style.object-fit]="objectFit"
				[class.fast-trans]="!disableFade"
				[class.hide]="!isLoaded()"
				(load)="onLoad()" />
		}
		<!--  -->
		@if (zoomable) {
			<span
				class="flex absolute"
				aria-hidden="true">
				<app-svg-icon
					icon="zoom"
					width="24"
					height="24" />
			</span>
		}
	`,
	host: {
		"[class]": "hostClasses",
		"[class.ready]": "isLoaded()",
		"[style]": "style",
		"[style.backgroundImage]": "blurDataURL()",
		"[style.backgroundSize]": "blurDataURL() ? 'cover' : null",
		"[style.backgroundPosition]": "blurDataURL() ? 'center' : null",
		"[style.backgroundRepeat]": "blurDataURL() ? 'no-repeat' : null",
		"(click)": "clicked.emit()",
		"(keydown.enter)": "clicked.emit()",
		"(keydown.space)": "$event.preventDefault(); clicked.emit()",
	},
	styles: `
		span {
			inset-block-end: 0.5rem;
			inset-inline-end: 0.5rem;
			padding: 0.25rem;
			background: color-mix(in srgb, var(--scdclr9) 80%, transparent);
			fill: var(--scdclr1);
			border-radius: 0.25rem;
		}
	`,
})
export class ImageContainerComponent implements OnInit {
	@Input({ required: true }) src!: string
	@Input() alt = ""
	@Input() style: Record<string, string> = {}
	@Input() className = ""
	@Input() width?: number
	@Input() height?: number
	@Input() priority = false
	@Input() disableFade = false
	@Input() sizes = "100vw"
	@Input() objectFit: "cover" | "contain" = "cover"
	@Input({ transform: booleanAttribute }) zoomable = false

	clicked = output<void>()

	readonly isLoaded = signal(false)

	ngOnInit() {
		this.isLoaded.set(this.disableFade)
	}

	onLoad() {
		this.isLoaded.set(true)
	}

	get useFill(): boolean {
		return this.width === undefined || this.height === undefined
	}

	get hostClasses(): string {
		const positionClass = this.useFill || this.zoomable ? "relative" : ""
		return `flex ${positionClass} ${this.className}`.trim()
	}

	blurDataURL(): string | null {
		if (this.isLoaded() || !this.src || !this.src.includes("res.cloudinary.com")) return null

		const lowResUrl = cloudinaryLoader({ src: this.src, width: 25 })

		return `url('${lowResUrl}')`
	}
}
