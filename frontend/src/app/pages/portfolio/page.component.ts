import {
	Component,
	computed,
	DOCUMENT,
	effect,
	inject,
	LOCALE_ID,
	OnInit,
	untracked,
} from "@angular/core"
import { Title, Meta } from "@angular/platform-browser"
import { RouterLink } from "@angular/router"
import { NgOptimizedImage } from "@angular/common"

import { PortfolioItem } from "@/shared/interfaces/portfolio"
import { getPortfolioImageRatio, getPortfolioImageSrc } from "@/shared/utilities/portfolio.utils"
import { localizeUrl } from "@/shared/utilities/locale.utils"

import { SystemStore } from "@/core/stores/system.store"

import { PortfolioService } from "@/core/services/api/portfolio/portfolio.service"

import { SvgIconComponent } from "@/shared/components/icon/icon.component"
import { LoadingComponent } from "@/shared/components/loading/loading.component"
import { ErrorBannerComponent } from "@/shared/components/error-banner/banner.component"
import {
	injectPortfolioQuery,
	PortfolioFiltersComponent,
} from "@/shared/components/portfolio/filters.component"

const PAGE_TITLE = $localize`:@@portfolio.meta.title:Portfolio | Kuvshinov Software`
const PAGE_URL = "/portfolio/"
const PAGE_DESC = $localize`:@@portfolio.meta.desc:Browse through the projects, clients and more that have been impacted by us.`

@Component({
	selector: "main[app-portfolio-page]",
	standalone: true,
	imports: [
		NgOptimizedImage,
		SvgIconComponent,
		RouterLink,
		LoadingComponent,
		ErrorBannerComponent,
		PortfolioFiltersComponent,
	],
	templateUrl: "./page.html",
	styleUrl: "./page.css",
	host: {
		id: "main-content",
		class: "min-h-svh w-h-full block",
	},
})
export default class PageComponent implements OnInit {
	private readonly title = inject(Title)
	private readonly meta = inject(Meta)
	private readonly document = inject(DOCUMENT)
	private readonly locale = inject(LOCALE_ID)
	private readonly store = inject(SystemStore)
	protected readonly portfolioService = inject(PortfolioService)

	protected readonly filters = injectPortfolioQuery()

	protected readonly isMobile = computed(() => this.store.deviceType() === "mobile")

	protected readonly iconSize = computed(() => (this.store.deviceType() === "desktop" ? 32 : 24))

	protected readonly projectCount = computed(() => this.portfolioService.portfolioItems().length)

	protected readonly getPortfolioImageSrc = getPortfolioImageSrc
	protected readonly getPortfolioImageRatio = getPortfolioImageRatio

	constructor() {
		effect(() => {
			const search = this.filters.searchTerm()
			const techs = this.filters.selectedTechs()

			untracked(() => this.portfolioService.fetchPortfolioItems(search, techs))
		})
	}

	ngOnInit() {
		this.title.setTitle(PAGE_TITLE)
		this.meta.updateTag({ name: "description", content: PAGE_DESC })
		this.meta.updateTag({ property: "og:title", content: PAGE_TITLE })
		this.meta.updateTag({ property: "og:description", content: PAGE_DESC })

		const absoluteUrl = localizeUrl(this.locale, PAGE_URL)
		this.meta.updateTag({ property: "og:url", content: absoluteUrl })

		this.setCanonicalUrl(absoluteUrl)
	}

	private setCanonicalUrl(url: string) {
		let link: HTMLLinkElement | null = this.document.querySelector('link[rel="canonical"]')

		if (!link) {
			link = this.document.createElement("link")
			link.setAttribute("rel", "canonical")
			this.document.head.appendChild(link)
		}
		link.setAttribute("href", url)
	}

	getImageAriaLabel(item: PortfolioItem): string {
		return $localize`:@@portfolio.img_click.aria:View full size image of ${item.title}:title:`
	}

	openImage(src: string) {
		this.store.openModal("image-modal", { src })
	}
}
