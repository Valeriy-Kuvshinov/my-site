import {
	Component,
	inject,
	signal,
	computed,
	HostListener,
	DestroyRef,
	Input,
	OnInit,
} from "@angular/core"

import { SupportedLanguage } from "@/shared/interfaces/locale"
import { LANGUAGES } from "@/shared/constants/languages"

import { SystemStore } from "@/core/stores/system.store"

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
	},
})
export class LanguageSelectComponent implements OnInit {
	@Input() position: "up" | "down" = "down"

	private readonly destroyRef = inject(DestroyRef)
	private readonly store = inject(SystemStore)
	private readonly clickOutside = inject(ClickOutsideDirective)

	protected readonly isOpen = signal(false)

	protected readonly options = LANGUAGES

	protected readonly activeOption = computed(
		() =>
			this.options.find((opt) => opt.code === this.store.currentLanguage()) || this.options[0]
	)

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

	selectLanguage(code: SupportedLanguage) {
		this.store.switchLanguage(code)
		this.close()
	}

	@HostListener("window:keydown.escape")
	onEscape() {
		if (this.isOpen()) this.close()
	}
}
