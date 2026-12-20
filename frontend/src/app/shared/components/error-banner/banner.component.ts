import { Component, ChangeDetectionStrategy, Input, computed } from "@angular/core"
import { RouterLink } from "@angular/router"
import { NgOptimizedImage } from "@angular/common"

import { SvgIconComponent } from "../icon/icon.component"

type ErrorBannerType = "general" | "search"

@Component({
	selector: "app-error-banner",
	standalone: true,
	imports: [NgOptimizedImage, RouterLink, SvgIconComponent],
	templateUrl: "./banner.html",
	styleUrl: "./banner.css",
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: "flex flex-col items-center gap-8 w-full",
	},
})
export class ErrorBannerComponent {
	@Input({ required: true }) message!: string
	@Input() type: ErrorBannerType = "general"
	@Input() showReturn = true

	protected readonly imgSrc = computed(() => {
		return this.type === "search" ? "/images/missing.avif" : "/images/error.avif"
	})
}
