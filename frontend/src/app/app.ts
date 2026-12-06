import { Component, DestroyRef, DOCUMENT, inject, OnInit, PLATFORM_ID, signal } from "@angular/core"
import { NavigationEnd, Router, RouterOutlet, Scroll } from "@angular/router"
import { isPlatformBrowser } from "@angular/common"
import { takeUntilDestroyed } from "@angular/core/rxjs-interop"
import { filter } from "rxjs"

import { HeaderComponent } from "./shared/components/header/header.component"
import { FooterComponent } from "./shared/components/footer/footer.component"
import { SvgIconComponent } from "./shared/components/icon/icon.component"
import { AsideMenuComponent } from "./shared/components/aside-menu/menu.component"
import { CookieConsentComponent } from "./shared/components/cookie-consent/cookie.component"
import { ImageModalComponent } from "./shared/components/image-modal/modal-component"
import { A11yMenuComponent } from "./features/a11y-menu/menu.component"
import { SystemMessageComponent } from "./features/system-message/system-message.component"
import { ScreenReaderAnnouncerComponent } from "./features/screen-reader-announcer/screen-reader-announcer.component"

const SCROLL_THRESHOLD_PIXELS = 300

@Component({
	selector: "app-root",
	standalone: true,
	imports: [
		RouterOutlet,
		ScreenReaderAnnouncerComponent,
		HeaderComponent,
		FooterComponent,
		A11yMenuComponent,
		SystemMessageComponent,
		SvgIconComponent,
		AsideMenuComponent,
		CookieConsentComponent,
		ImageModalComponent,
	],
	templateUrl: "./app.html",
	styleUrl: "./app.css",
	host: {
		style: "display: contents",
	},
})
export class App implements OnInit {
	private readonly platformId = inject(PLATFORM_ID)
	private readonly destroyRef = inject(DestroyRef)
	private readonly document = inject(DOCUMENT)
	private readonly router = inject(Router)

	readonly showBackToTop = signal(false)

	constructor() {
		this.initRouteChangeHandling()
	}

	ngOnInit() {
		if (isPlatformBrowser(this.platformId)) {
			const handleScroll = () => {
				const shouldBeVisible = window.scrollY > SCROLL_THRESHOLD_PIXELS

				if (this.showBackToTop() !== shouldBeVisible) {
					this.showBackToTop.set(shouldBeVisible)
				}
			}
			window.addEventListener("scroll", handleScroll, { passive: true })

			handleScroll()

			this.destroyRef.onDestroy(() => {
				window.removeEventListener("scroll", handleScroll)
			})
		}
	}

	private initRouteChangeHandling() {
		if (!isPlatformBrowser(this.platformId)) return

		let lastPath: string | null = null

		this.router.events
			.pipe(
				filter((event): event is Scroll => event instanceof Scroll),
				takeUntilDestroyed(this.destroyRef)
			)
			.subscribe(({ routerEvent, position, anchor }) => {
				if (!(routerEvent instanceof NavigationEnd)) return

				const path = routerEvent.urlAfterRedirects.split(/[?#]/)[0]

				const isFirstLoad = lastPath === null
				const isSamePage = path === lastPath

				lastPath = path

				if (isFirstLoad || isSamePage) return

				this.scrollAfterNavigation(position, anchor)
				this.focusPageHeading()
			})
	}

	private scrollAfterNavigation(position: [number, number] | null, anchor: string | null) {
		if (position) {
			window.scrollTo({ left: position[0], top: position[1], behavior: "instant" })
			return
		}
		const target = anchor ? this.document.getElementById(anchor) : null

		if (target) target.scrollIntoView({ behavior: "instant" })
		else window.scrollTo({ top: 0, behavior: "instant" })
	}

	private focusPageHeading() {
		const main = this.document.getElementById("main-content")
		const target = main?.querySelector<HTMLElement>("h1") ?? main

		if (!target) return

		target.setAttribute("tabindex", "-1")
		target.focus({ preventScroll: true })
	}

	scrollToTarget(targetId: string, event: Event) {
		event.preventDefault()

		if (isPlatformBrowser(this.platformId)) {
			const element = this.document.getElementById(targetId)

			if (element) {
				element.scrollIntoView({ behavior: "smooth" })

				element.setAttribute("tabindex", "-1")
				element.focus({ preventScroll: true })
			}
		}
	}
}
