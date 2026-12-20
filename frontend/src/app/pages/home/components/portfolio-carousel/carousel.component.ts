import { Component, ChangeDetectionStrategy, signal, computed, inject } from "@angular/core"
import { NgOptimizedImage } from "@angular/common"

import { PortfolioItem } from "@/shared/interfaces/portfolio"
import { getPortfolioImageSrc, getPortfolioImageRatio } from "@/shared/utilities/portfolio.utils"

import { SystemStore } from "@/core/stores/system.store"

import { SvgIconComponent } from "@/shared/components/icon/icon.component"

const PORTFOLIO_SLIDES: PortfolioItem[] = [
	{
		title: $localize`:@@home.portfolio.noffty.title:Noffty Productions Gaming Hub`,
		description: $localize`:@@home.portfolio.noffty.desc:An HTML5 game hosting platform for an indie games company to showcase their portfolio.`,
		media: [
			{
				desktopSrc:
					"https://res.cloudinary.com/oee6altn/image/upload/v1796745044/portfolio/desktop/noffty-desktop-53d958.avif",
				mobileSrc:
					"https://res.cloudinary.com/oee6altn/image/upload/v1796745047/portfolio/mobile/noffty-mobile-6edb55.avif",
				alt: $localize`:@@home.portfolio.noffty.alt:Screenshot of the Noffty Productions gaming hub`,
			},
		],
		isOpenSource: false,
		technologies: [
			"Next.js",
			"React",
			"Zustand",
			"Node.js",
			"Express",
			"MongoDB (NoSQL)",
			"JavaScript",
			"TypeScript",
			"HTML",
			"CSS",
		],
	},
	{
		title: $localize`:@@home.portfolio.micro.title:Micro Mineral Accessibility`,
		description: $localize`:@@home.portfolio.micro.desc:Retrofitting an entire Wordpress E-commerce platform to natively meet strict AA Israeli accessibility standards while restoring payment gateway stability.`,
		media: [
			{
				desktopSrc:
					"https://res.cloudinary.com/oee6altn/image/upload/v1796745237/portfolio/desktop/micro-mineral-desktop-eccae7.avif",
				mobileSrc:
					"https://res.cloudinary.com/oee6altn/image/upload/v1796745240/portfolio/mobile/micro-mineral-mobile-6140f8.avif",
				alt: $localize`:@@home.portfolio.micro.alt:Screenshot of the Micro Mineral accessible home page`,
			},
		],
		isOpenSource: false,
		technologies: ["WordPress", "WooCommerce", "Elementor", "JavaScript", "HTML", "CSS"],
	},
	{
		title: $localize`:@@home.portfolio.ori.title:Ori Carlin Art Site`,
		description: $localize`:@@home.portfolio.ori.desc:Developed a crafts showcase with local US E-commerce platform for an American artist.`,
		media: [
			{
				desktopSrc:
					"https://res.cloudinary.com/oee6altn/image/upload/v1796746280/portfolio/desktop/oricarlin-desktop-29d5b0.avif",
				mobileSrc:
					"https://res.cloudinary.com/oee6altn/image/upload/v1796746283/portfolio/mobile/oricarlin-mobile-b57c01.avif",
				alt: $localize`:@@home.portfolio.ori.alt:Screenshot of the Ori Carlin pottery home page`,
			},
		],
		isOpenSource: false,
		technologies: [
			"Angular",
			"NgRx",
			"Node.js",
			"Express",
			"MongoDB (NoSQL)",
			"TypeScript",
			"JavaScript",
			"HTML",
			"CSS",
			"Sass",
		],
	},
]

@Component({
	selector: "app-portfolio-carousel",
	standalone: true,
	imports: [SvgIconComponent, NgOptimizedImage],
	templateUrl: "./carousel.html",
	styleUrl: "./carousel.css",
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: "flex w-full relative",
	},
})
export class PortfolioCarouselComponent {
	private readonly store = inject(SystemStore)

	private readonly isRtl = computed(() => this.store.currentLanguage() === "he")

	protected readonly isMobile = computed(() => this.store.deviceType() === "mobile")

	protected readonly arrowSize = computed(() => (!this.isMobile() ? 48 : 32))
	protected readonly zoomSize = computed(() => (this.store.deviceType() === "desktop" ? 32 : 24))

	protected readonly slides = PORTFOLIO_SLIDES

	protected readonly currentIdx = signal(0)

	protected readonly isFirstSlide = computed(() => this.currentIdx() === 0)
	protected readonly isLastSlide = computed(() => this.currentIdx() === this.slides.length - 1)

	protected readonly transformStyle = computed(() => {
		const dirMultiplier = this.isRtl() ? 1 : -1
		return `translateX(${this.currentIdx() * 100 * dirMultiplier}%)`
	})

	protected readonly getPortfolioImageSrc = getPortfolioImageSrc
	protected readonly getPortfolioImageRatio = getPortfolioImageRatio

	nextSlide() {
		if (!this.isLastSlide()) this.currentIdx.update((i) => i + 1)
	}

	prevSlide() {
		if (!this.isFirstSlide()) this.currentIdx.update((i) => i - 1)
	}

	getImageAriaLabel(slide: PortfolioItem): string {
		return $localize`:@@home.portfolio.img_click.aria:View full size image of ${slide.title}`
	}

	openImage(src: string) {
		this.store.openModal("image-modal", { src })
	}
}
