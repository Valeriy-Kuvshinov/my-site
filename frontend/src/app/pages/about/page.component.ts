import { Component, computed, DOCUMENT, inject, LOCALE_ID, OnInit } from "@angular/core"
import { Title, Meta } from "@angular/platform-browser"
import { RouterLink } from "@angular/router"
import { NgOptimizedImage } from "@angular/common"

import { localizeUrl } from "@/shared/utilities/locale.utils"

import { SystemStore } from "@/core/stores/system.store"

import { SvgIconComponent } from "@/shared/components/icon/icon.component"
import { TimelineComponent } from "./components/timeline.component"

const PAGE_TITLE = $localize`:@@about.meta.title:About | Kuvshinov Software`
const PAGE_URL = "/about/"
const PAGE_DESC = $localize`:@@about.meta.desc:Find out more about the man behind the business.`

@Component({
	selector: "main[app-about-page]",
	standalone: true,
	imports: [RouterLink, NgOptimizedImage, TimelineComponent, SvgIconComponent],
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
	protected readonly store = inject(SystemStore)

	protected readonly resumeUrl = computed(() =>
		this.store.currentLanguage() === "he"
			? "/cv/Valeriy-Kuvshinov-Full-Stack-Engineer-hebrew.pdf"
			: "/cv/Valeriy-Kuvshinov-Full-Stack-Engineer.pdf"
	)

	protected readonly resumeName = computed(() =>
		this.store.currentLanguage() === "he"
			? "Valeriy-Kuvshinov-Full-Stack-Engineer-hebrew.pdf"
			: "Valeriy-Kuvshinov-Full-Stack-Engineer.pdf"
	)

	protected readonly iconSize = computed(() => (this.store.deviceType() === "desktop" ? 32 : 24))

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

	protected openImage(src: string) {
		this.store.openModal("image-modal", { src })
	}
}
