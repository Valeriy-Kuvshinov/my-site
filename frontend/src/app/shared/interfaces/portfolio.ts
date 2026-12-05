import { LocalizedString } from "./locale"

export type ImageVariant = "desktop" | "mobile"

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
	linkUrl?: string | null
	githubUrl?: string | null
	note?: LocalizedString | null
	isOpenSource: boolean
	technologies: string[]
	createdAt?: string
}

// Display
export interface PortfolioMediaItem {
	desktopSrc: string
	mobileSrc?: string
	alt: string
}

export interface PortfolioItem {
	id?: number
	title: string
	description: string
	media: PortfolioMediaItem[]
	linkUrl?: string
	githubUrl?: string
	note?: string
	isOpenSource: boolean
	technologies: string[]
	createdAt?: string
}
