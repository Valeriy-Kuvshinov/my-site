import { Component, computed, DOCUMENT, inject, LOCALE_ID, OnInit } from "@angular/core"
import { Title, Meta } from "@angular/platform-browser"
import { RouterLink } from "@angular/router"
import { NgOptimizedImage } from "@angular/common"

import { IconName } from "@/shared/components/icon/icon.map"
import { localizeUrl } from "@/shared/utilities/locale.utils"

import { SystemStore } from "@/core/stores/system.store"

import { RevealDirective } from "@/shared/directives/reveal.directive"

import { SvgIconComponent } from "@/shared/components/icon/icon.component"
import { TimelineComponent } from "./components/timeline.component"

interface Reason {
	title: string
	description: string
}

interface StackGroup {
	title: string
	skills: string[]
}

interface AvailabilityRole extends Reason {
	icon: IconName
}

const PAGE_TITLE = $localize`:@@about.meta.title:About | Kuvshinov Software`
const PAGE_URL = "/about/"
const PAGE_DESC = $localize`:@@about.meta.desc:Find out more about the man behind the business.`

const REASONS: Reason[] = [
	{
		title: $localize`:@@about.reason.p1.title:Security by Discipline`,
		description: $localize`:@@about.reason.p1.desc:Military intelligence taught me to assume every system will be probed. I design backends with a zero-trust mindset and follow the OWASP Top 10: every request is validated, APIs are rate-limited and sessions are kept in secure HTTP-only cookies. My servers sit behind Cloudflare, a firewall and fail2ban.`,
	},
	{
		title: $localize`:@@about.reason.p2.title:Accessibility by Design`,
		description: $localize`:@@about.reason.p2.desc:I write native, semantic code to WCAG 2.1 AA and test it the way people use it: with the NVDA screen reader and keyboard-only walkthroughs. Accessibility is part of the build, not a patch at the end.`,
	},
	{
		title: $localize`:@@about.reason.p3.title:Infrastructure Independence`,
		description: $localize`:@@about.reason.p3.desc:I build systems you fully own: your servers, your code and your data. That avoids vendor lock-in and expensive managed-platform subscriptions, and keeps monthly costs predictable.`,
	},
]

const STACK: StackGroup[] = [
	{
		title: $localize`:@@about.stack.cat1:Languages`,
		skills: ["TypeScript", "JavaScript", "Java", "Python", "C", "Bash", "HTML", "CSS"],
	},
	{
		title: $localize`:@@about.stack.cat2:Frontend`,
		skills: ["Angular", "React", "Next.js", "Svelte", "Electron", "Tailwind CSS", "JavaFX"],
	},
	{
		title: $localize`:@@about.stack.cat3:Backend`,
		skills: ["Node.js", "NestJS", "Express", "Spring Boot"],
	},
	{
		title: $localize`:@@about.stack.cat4:Databases`,
		skills: ["PostgreSQL", "MongoDB", "Supabase"],
	},
	{
		title: $localize`:@@about.stack.cat5:DevOps`,
		skills: ["AWS", "Oracle Cloud (OCI)", "Cloudflare", "Docker", "GitHub Actions", "Linux"],
	},
	{
		title: $localize`:@@about.stack.cat6:AI Tools`,
		skills: ["Gemini", "Claude Code", "ChatGPT"],
	},
]

const ROLES: AvailabilityRole[] = [
	{
		icon: "briefcase",
		title: $localize`:@@about.availability.role1:Independent Contracts`,
		description: $localize`:@@about.availability.desc1:I work with businesses to build custom software, cut monthly cloud hosting costs, and meet WCAG 2.1 AA or higher to lower their accessibility legal risk.`,
	},
	{
		icon: "office",
		title: $localize`:@@about.availability.role2:Full-Time Roles`,
		description: $localize`:@@about.availability.desc2:I'm looking for Full Stack or Backend Engineer roles on teams that care about data security, accessible interfaces and cost-efficient infrastructure.`,
	},
]

@Component({
	selector: "main[app-about-page]",
	standalone: true,
	imports: [RouterLink, NgOptimizedImage, TimelineComponent, SvgIconComponent, RevealDirective],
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

	protected readonly reasons = REASONS
	protected readonly stack = STACK
	protected readonly roles = ROLES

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
