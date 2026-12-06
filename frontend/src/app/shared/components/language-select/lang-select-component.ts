import {
	Component,
	inject,
	signal,
	computed,
	HostListener,
	DestroyRef,
	Input,
	OnInit,
	DOCUMENT,
	ElementRef,
	LOCALE_ID,
	viewChild,
} from "@angular/core"
import { toSignal } from "@angular/core/rxjs-interop"
import { Router, NavigationEnd } from "@angular/router"
import { filter, map } from "rxjs"

import { SupportedLanguage } from "@/shared/interfaces/locale"
import { LANGUAGES } from "@/shared/constants/languages"

import { ClickOutsideDirective } from "@/shared/directives/click-outside.directive"

import { SvgIconComponent } from "../icon/icon.component"

@Component({
	selector: "app-language-select",
	standalone: true,
	imports: [SvgIconComponent],
	hostDirectives: [ClickOutsideDirective],
	templateUrl: "./lang-select.html",
	styleUrl: "./lang-select.css",
	host: {
		class: "flex column relative",
		"(focusout)": "onFocusOut($event)",
	},
})
export class LanguageSelectComponent implements OnInit {
	@Input() position: "up" | "down" = "down"

	private readonly destroyRef = inject(DestroyRef)
	private readonly document = inject(DOCUMENT)
	private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
	private readonly router = inject(Router)
	private readonly locale = inject(LOCALE_ID)
	private readonly clickOutside = inject(ClickOutsideDirective)

	private readonly toggleBtnRef = viewChild.required<ElementRef<HTMLButtonElement>>("toggleBtn")

	protected readonly isOpen = signal(false)

	protected readonly options = LANGUAGES

	protected readonly activeOption =
		this.options.find(({ code }) => code === this.locale) ?? this.options[0]

	private readonly routerUrl = toSignal(
		this.router.events.pipe(
			filter((event) => event instanceof NavigationEnd),
			map(() => this.router.url)
		),
		{ initialValue: this.router.url }
	)

	protected readonly hrefs = computed(() => {
		const path = this.routerUrl().split(/[?#]/)[0]
		const withSlash = path.endsWith("/") ? path : `${path}/`

		return Object.fromEntries(
			this.options.map(({ code }) => [
				code,
				code === "en" ? withSlash : `/${code}${withSlash}`,
			])
		) as Record<SupportedLanguage, string>
	})

	ngOnInit() {
		const sub = this.clickOutside.appClickOutside.subscribe(() => this.close())
		this.destroyRef.onDestroy(() => sub.unsubscribe())
	}

	toggleOpen() {
		this.isOpen.update((value) => !value)
	}

	close() {
		this.isOpen.set(false)
	}

	onFocusOut(event: FocusEvent) {
		const next = event.relatedTarget as Node | null

		if (next && !this.host.nativeElement.contains(next)) this.close()
	}

	@HostListener("window:keydown.escape")
	onEscape() {
		if (!this.isOpen()) return

		const hadFocus = this.host.nativeElement.contains(this.document.activeElement)

		this.close()

		if (hadFocus) this.toggleBtnRef().nativeElement.focus()
	}
}
