import { Component, inject } from "@angular/core"
import { NgOptimizedImage } from "@angular/common"

import { SystemStore } from "@/core/stores/system.store"

import { SvgIconComponent } from "@/shared/components/icon/icon.component"

@Component({
	selector: "app-extension",
	standalone: true,
	imports: [NgOptimizedImage, SvgIconComponent],
	templateUrl: "./extension.html",
	styleUrl: "./extension.css",
	host: {
		class: "flex flex-col items-center w-full",
	},
})
export class ExtensionComponent {
	private readonly store = inject(SystemStore)

	openImage(src: string) {
		this.store.openModal("image-modal", {
			src,
			isMobile: false,
		})
	}
}
