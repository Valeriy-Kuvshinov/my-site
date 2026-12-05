import { Meta } from "@angular/platform-browser"
import { Component, effect, inject, PLATFORM_ID, untracked } from "@angular/core"
import { RouterLink } from "@angular/router"
import { isPlatformBrowser } from "@angular/common"

import { PortfolioItem } from "@/shared/interfaces/portfolio"

import { SystemStore } from "@/core/stores/system.store"

import { PortfolioService } from "@/core/services/api/portfolio/portfolio.service"

import { ConfirmationModalComponent } from "@/shared/components/confirmation-modal/modal.component"
import { ErrorBannerComponent } from "@/shared/components/error-banner/banner.component"
import { ImageContainerComponent } from "@/shared/components/general/image-container.component"
import { LoadingComponent } from "@/shared/components/loading/loading.component"
import {
	PortfolioFiltersComponent,
	injectPortfolioFilters,
} from "@/shared/components/portfolio/filters.component"

@Component({
	selector: "main[app-admin-page]",
	standalone: true,
	imports: [
		RouterLink,
		ImageContainerComponent,
		LoadingComponent,
		ErrorBannerComponent,
		ConfirmationModalComponent,
		PortfolioFiltersComponent,
	],
	templateUrl: "./page.html",
	styleUrl: "./page.css",
	host: {
		id: "main-content",
		class: "w-h-full block",
	},
})
export default class PageComponent {
	private readonly meta = inject(Meta)
	private readonly platformId = inject(PLATFORM_ID)
	protected readonly store = inject(SystemStore)
	protected readonly portfolioService = inject(PortfolioService)

	protected readonly filters = injectPortfolioFilters()

	constructor() {
		this.meta.updateTag({ name: "robots", content: "noindex" })

		effect(() => {
			const search = this.filters.searchTerm()
			const techs = this.filters.selectedTechs()

			// Browser only: the build must not bake the item list into the static page
			if (!isPlatformBrowser(this.platformId)) return

			untracked(() => this.portfolioService.fetchPortfolioItems(search, techs))
		})
	}

	confirmDelete(item: PortfolioItem) {
		if (!item.id) return

		const id = item.id

		this.store.openModal("confirmation-modal", `You are about to delete ${item.title}!`, () =>
			this.portfolioService.deleteItem(id)
		)
	}
}
