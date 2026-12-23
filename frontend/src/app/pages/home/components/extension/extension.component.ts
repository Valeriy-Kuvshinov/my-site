import { Component, computed, inject } from "@angular/core"
import { NgOptimizedImage } from "@angular/common"

import { SystemStore } from "@/core/stores/system.store"

import { RevealDirective } from "@/shared/directives/reveal.directive"

import { SvgIconComponent } from "@/shared/components/icon/icon.component"

@Component({
	selector: "app-extension",
	standalone: true,
	imports: [NgOptimizedImage, SvgIconComponent, RevealDirective],
	templateUrl: "./extension.html",
	styleUrl: "./extension.css",
	host: {
		class: "flex flex-col items-center w-full",
	},
})
export class ExtensionComponent {
	private readonly store = inject(SystemStore)

	protected readonly iconSize = computed(() => (this.store.deviceType() === "desktop" ? 32 : 24))

	openImage(src: string) {
		this.store.openModal("image-modal", { src, focusX: 0.85 })
	}
}
