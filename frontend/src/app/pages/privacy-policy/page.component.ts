import { Component, DOCUMENT, inject, LOCALE_ID, OnInit } from "@angular/core"
import { Meta, Title } from "@angular/platform-browser"
import { RouterLink } from "@angular/router"

import { localizeUrl } from "@/shared/utilities/locale.utils"

const PAGE_TITLE = $localize`:@@privacy.meta.title:Privacy Policy | Kuvshinov Software`
const PAGE_URL = "/privacy-policy/"
const PAGE_DESC = $localize`:@@privacy.meta.desc:How kuvware.com and the Did Not Get It browser extension handle your data.`

@Component({
	selector: "main[app-privacy-policy-page]",
	standalone: true,
	imports: [RouterLink],
	templateUrl: "./page.html",
	styleUrl: "../../../assets/pages/policy-page.css",
	host: {
		id: "main-content",
		class: "min-h-screen w-h-full block",
	},
})
export default class PageComponent implements OnInit {
	private readonly title = inject(Title)
	private readonly meta = inject(Meta)
	private readonly document = inject(DOCUMENT)
	private readonly locale = inject(LOCALE_ID)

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
}
