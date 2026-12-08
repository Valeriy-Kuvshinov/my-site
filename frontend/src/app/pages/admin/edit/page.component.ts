import { Component, computed, effect, inject, signal, untracked } from "@angular/core"
import { Meta } from "@angular/platform-browser"
import { toSignal } from "@angular/core/rxjs-interop"
import { RouterLink, ActivatedRoute, Router } from "@angular/router"

import { PortfolioEntity } from "@/shared/interfaces/portfolio"
import { LocalizedString } from "@/shared/interfaces/locale"

import { toErrorMessage } from "@/shared/utilities/error.utils"

import { SystemStore } from "@/core/stores/system.store"

import { PortfolioService } from "@/core/services/api/portfolio/portfolio.service"

import { ConfirmationModalComponent } from "@/shared/components/confirmation-modal/modal.component"
import { ErrorBannerComponent } from "@/shared/components/error-banner/banner.component"
import { SvgIconComponent } from "@/shared/components/icon/icon.component"
import { LoadingComponent } from "@/shared/components/loading/loading.component"
import { PortfolioFormComponent } from "./components/form.component"

const DEFAULT_DESKTOP_SRC =
	"https://res.cloudinary.com/oee6altn/image/upload/v1796595855/zmbzvexomb5jmawvpqzd.avif"

const EMPTY_TEXT: LocalizedString = { en: "", ru: "", he: "" }

const DEFAULT_ITEM: PortfolioEntity = {
	title: EMPTY_TEXT,
	description: EMPTY_TEXT,
	media: [{ desktopSrc: DEFAULT_DESKTOP_SRC, alt: EMPTY_TEXT }],
	isOpenSource: false,
	technologies: [],
}

@Component({
	selector: "main[app-edit-page]",
	standalone: true,
	imports: [
		RouterLink,
		SvgIconComponent,
		LoadingComponent,
		ErrorBannerComponent,
		ConfirmationModalComponent,
		PortfolioFormComponent,
	],
	templateUrl: "./page.html",
	styleUrl: "./page.css",
	host: {
		id: "main-content",
		class: "min-h-screen w-h-full block",
	},
})
export default class PageComponent {
	private readonly meta = inject(Meta)
	private readonly route = inject(ActivatedRoute)
	private readonly router = inject(Router)
	private readonly store = inject(SystemStore)
	private readonly portfolioService = inject(PortfolioService)

	private readonly queryMap = toSignal(this.route.queryParamMap)

	protected readonly itemId = computed(() => {
		const id = Number(this.queryMap()?.get("id"))

		return Number.isInteger(id) && id > 0 ? id : null
	})

	protected readonly item = signal<PortfolioEntity | null>(null)
	protected readonly isLoading = signal(false)
	protected readonly isProcessing = signal(false)
	protected readonly loadError = signal<string | null>(null)

	protected readonly DEFAULT_ITEM = DEFAULT_ITEM

	constructor() {
		this.meta.updateTag({ name: "robots", content: "noindex" })

		effect(() => {
			const id = this.itemId()

			untracked(() => this.loadItem(id))
		})
	}

	private async loadItem(id: number | null) {
		this.loadError.set(null)
		this.item.set(null)

		if (id === null) return

		this.isLoading.set(true)

		// Each check skips the result when a newer ?id arrived while this one was loading
		try {
			const entity = await this.portfolioService.getEntity(id)

			if (id === this.itemId()) this.item.set(entity)
		} catch (error) {
			if (id === this.itemId()) this.loadError.set(toErrorMessage(error))
		} finally {
			if (id === this.itemId()) this.isLoading.set(false)
		}
	}

	async onSave(entity: PortfolioEntity) {
		this.isProcessing.set(true)

		const saved = await this.portfolioService.saveItem({
			...entity,
			id: this.itemId() ?? undefined,
		})
		this.isProcessing.set(false)

		if (saved) this.router.navigate(["/admin/"])
	}

	onDelete() {
		const item = this.item()

		if (!item?.id) return

		const { id } = item

		this.store.openModal(
			"confirmation-modal",
			`You are about to delete ${item.title.en}!`,
			async () => {
				this.isProcessing.set(true)

				const isDeleted = await this.portfolioService.deleteItem(id)

				this.isProcessing.set(false)

				if (isDeleted) this.router.navigate(["/admin/"])
			}
		)
	}
}
