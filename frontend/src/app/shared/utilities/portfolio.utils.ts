import { PortfolioMediaItem } from "../interfaces/portfolio"

export function getPortfolioImageSrc(media: PortfolioMediaItem, isMobile: boolean): string {
	if (isMobile && media.mobileSrc) return media.mobileSrc

	return media.desktopSrc
}

export function getPortfolioImageRatio(media: PortfolioMediaItem, isMobile: boolean): string {
	if (isMobile && media.mobileSrc) return "9 / 16"

	return "16 / 9"
}
