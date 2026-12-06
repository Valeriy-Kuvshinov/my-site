import { Injectable, inject, signal } from "@angular/core"

import { LocalizedString, SupportedLanguage } from "@/shared/interfaces/locale"
import { PortfolioItem, PortfolioEntity, ImageVariant } from "@/shared/interfaces/portfolio"
import { QueryParams } from "@/shared/interfaces/network"

import { toErrorMessage } from "@/shared/utilities/error.utils"

import { SystemStore } from "@/core/stores/system.store"

import { HttpService } from "../http.service"

const PORTFOLIO_ENDPOINT = "portfolio"

function mapEntityToDisplayItem(entity: PortfolioEntity, lang: SupportedLanguage): PortfolioItem {
	const extractString = (val?: LocalizedString | null): string => {
		if (!val) return ""

		return val[lang] || val.en || ""
	}
	return {
		id: entity.id,
		title: extractString(entity.title),
		description: extractString(entity.description),
		media: (entity.media || []).map((media) => ({
			desktopSrc: media.desktopSrc,
			mobileSrc: media.mobileSrc,
			alt: extractString(media.alt),
		})),
		note: extractString(entity.note),
		linkUrl: entity.linkUrl || "",
		githubUrl: entity.githubUrl || "",
		isOpenSource: entity.isOpenSource || false,
		technologies: entity.technologies || [],
	}
}

@Injectable({
	providedIn: "root",
})
export class PortfolioService {
	private readonly http = inject(HttpService)
	private readonly store = inject(SystemStore)

	private readonly _portfolioItems = signal<PortfolioItem[]>([])
	private readonly _isFetching = signal<boolean>(false)

	readonly portfolioItems = this._portfolioItems.asReadonly()
	readonly isFetching = this._isFetching.asReadonly()

	async fetchPortfolioItems(search?: string, technologies?: string[]): Promise<void> {
		this._isFetching.set(true)

		const params: QueryParams = {}

		if (search) params["search"] = search

		if (technologies && technologies.length > 0) {
			params["technologies"] = technologies.join(",")
		}
		try {
			const response = await this.http.get<PortfolioEntity[]>(PORTFOLIO_ENDPOINT, params)

			const currentLang = this.store.currentLanguage()

			const mapped = (response.data || []).map((item) =>
				mapEntityToDisplayItem(item, currentLang)
			)
			this._portfolioItems.set(mapped)
		} catch (err) {
			console.error("Failed to fetch portfolio", err)
			this._portfolioItems.set([])
		} finally {
			this._isFetching.set(false)
		}
	}

	async getEntity(id: number): Promise<PortfolioEntity> {
		const response = await this.http.get<PortfolioEntity>(`${PORTFOLIO_ENDPOINT}/${id}`)

		if (!response.data) throw new Error(`Portfolio item ${id} returned no data`)

		return response.data
	}

	async uploadImage(file: File, variant: ImageVariant): Promise<string> {
		const formData = new FormData()

		formData.append("variant", variant)
		formData.append("file", file)

		const response = await this.http.post<{ url: string }>(
			`${PORTFOLIO_ENDPOINT}/upload-image`,
			formData
		)
		if (!response.data?.url) throw new Error("Server returned no image URL")

		return response.data.url
	}

	async saveItem(item: PortfolioEntity): Promise<PortfolioEntity | null> {
		const { id, createdAt, ...payload } = item

		const endpoint = id ? `${PORTFOLIO_ENDPOINT}/update/${id}` : `${PORTFOLIO_ENDPOINT}/add`

		try {
			const response = id
				? await this.http.put<PortfolioEntity>(endpoint, payload)
				: await this.http.post<PortfolioEntity>(endpoint, payload)

			if (!response.data) throw new Error("Server returned empty data on save")

			this.store.showSuccess("Saved!", "Portfolio item saved successfully.")

			return response.data
		} catch (error) {
			this.store.showError("Save Failed", toErrorMessage(error))
			return null
		}
	}

	async deleteItem(id: number): Promise<boolean> {
		try {
			await this.http.delete(`${PORTFOLIO_ENDPOINT}/delete/${id}`)

			this._portfolioItems.update((items) => items.filter((item) => item.id !== id))

			this.store.showSuccess("Deleted", "Portfolio item removed.")

			return true
		} catch (error) {
			this.store.showError("Delete Failed", toErrorMessage(error))
			return false
		}
	}
}
