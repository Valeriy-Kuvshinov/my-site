import { LocalizedString } from "./locale.js"

// API
export interface PortfolioMediaEntity {
	desktopSrc: string
	mobileSrc?: string
	alt: LocalizedString
}

export interface PortfolioEntity {
	id?: number
	title: LocalizedString
	description: LocalizedString
	media: PortfolioMediaEntity[]
	linkUrl?: string
	githubUrl?: string
	note?: LocalizedString
	isOpenSource: boolean
	technologies?: string[]
	createdAt?: string
}
