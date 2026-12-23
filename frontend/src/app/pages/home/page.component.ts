import { Component, DOCUMENT, inject, LOCALE_ID, OnInit } from "@angular/core"
import { Title, Meta } from "@angular/platform-browser"
import { RouterLink } from "@angular/router"
import { NgOptimizedImage } from "@angular/common"

import { IconName } from "@/shared/components/icon/icon.map"
import { localizeUrl } from "@/shared/utilities/locale.utils"

import { CountUpDirective } from "@/shared/directives/count-up.directive"
import { RevealDirective } from "@/shared/directives/reveal.directive"

import { SvgIconComponent } from "@/shared/components/icon/icon.component"
import { TechCarouselComponent } from "./components/tech-carousel/carousel.component"
import { PortfolioCarouselComponent } from "./components/portfolio-carousel/carousel.component"
import { ExtensionComponent } from "./components/extension/extension.component"
import { HeroComponent } from "./components/hero/hero.component"
import { ReviewsComponent } from "./components/reviews/reviews.component"

interface Highlight {
	icon: IconName
	value: string
	label: string
}

interface Specialty {
	title: string
	description: string
}

const HIGHLIGHTS: Highlight[] = [
	{
		icon: "professional",
		value: "3+",
		label: $localize`:@@home.highlight.experience:Years of Experience`,
	},
	{
		icon: "production",
		value: "5+",
		label: $localize`:@@home.highlight.production:Live Production Systems`,
	},
	{ icon: "source", value: "4+", label: $localize`:@@home.highlight.oss:Open Source Projects` },
	{ icon: "github", value: "20+", label: $localize`:@@home.highlight.repos:GitHub Repositories` },
	{
		icon: "commits",
		value: "3000+",
		label: $localize`:@@home.highlight.commits:GitHub Commits`,
	},
]

const SPECIALTIES: Specialty[] = [
	{
		title: $localize`:@@home.specialty1.title:Full-Stack Engineering`,
		description: $localize`:@@home.specialty1.desc:I build custom web applications from scratch, with semantic markup, typed code and automated cloud deployments. No page-builder limits, and nothing you can't change later.`,
	},
	{
		title: $localize`:@@home.specialty2.title:Accessibility Audits & Fixes`,
		description: $localize`:@@home.specialty2.desc:I audit existing sites and fix the code itself to meet WCAG 2.1 AA and the Israeli standard IS 5568, going further toward AAA where it's practical. Real fixes, not an overlay.`,
	},
	{
		title: $localize`:@@home.specialty3.title:System Architecture & Optimization`,
		description: $localize`:@@home.specialty3.desc:I find and fix performance bottlenecks, secure legacy e-commerce platforms, and move systems onto infrastructure you own, so they can grow without a growing monthly bill.`,
	},
	{
		title: $localize`:@@home.specialty4.title:Screen Reader Tutoring`,
		description: $localize`:@@home.specialty4.desc:I tutor people one-on-one through sites that block them. I describe what's on screen and coach them through forms and checkouts, while they stay in full control.`,
	},
]

const PAGE_TITLE = $localize`:@@home.meta.title:Kuvshinov Software | Custom Apps, Digital Accessibility Services`
const PAGE_URL = "/"
const PAGE_DESC = $localize`:@@home.meta.desc:Kuvshinov Software: custom websites and backend systems, accessibility help, and open source projects, built with care.`

@Component({
	selector: "main[app-home-page]",
	standalone: true,
	imports: [
		SvgIconComponent,
		NgOptimizedImage,
		RouterLink,
		TechCarouselComponent,
		PortfolioCarouselComponent,
		ExtensionComponent,
		HeroComponent,
		ReviewsComponent,
		CountUpDirective,
		RevealDirective,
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

	protected readonly highlights = HIGHLIGHTS
	protected readonly specialties = SPECIALTIES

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
