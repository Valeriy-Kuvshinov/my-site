import { IconName } from "../components/icon/icon.map"

interface SocialLink {
	name: string
	url: string
	icon: IconName
	ariaLabel: string
}

export const WHATSAPP: SocialLink = {
	name: "WhatsApp",
	url: "https://wa.me/972524744605",
	icon: "whatsapp",
	ariaLabel: $localize`:@@socials.whatsapp.aria:Chat on WhatsApp (opens in a new tab)`,
}

export const SOCIAL_LINKS: SocialLink[] = [
	{
		name: "Fiverr",
		url: "https://www.fiverr.com/kuvware/",
		icon: "fiverr",
		ariaLabel: $localize`:@@socials.fiverr.aria:Fiverr profile (opens in a new tab)`,
	},
	{
		name: "GitHub",
		url: "https://github.com/Valeriy-Kuvshinov",
		icon: "github",
		ariaLabel: $localize`:@@socials.github.aria:GitHub profile (opens in a new tab)`,
	},
	{
		name: "LinkedIn",
		url: "https://www.linkedin.com/in/valeriy-kuvshin-ov/",
		icon: "linkedin",
		ariaLabel: $localize`:@@socials.linkedin.aria:LinkedIn profile (opens in a new tab)`,
	},
	{
		name: "Facebook",
		url: "https://www.facebook.com/valery.kuvshinov.75/",
		icon: "facebook",
		ariaLabel: $localize`:@@socials.facebook.aria:Facebook profile (opens in a new tab)`,
	},
	{
		name: "Email",
		url: "mailto:contact@kuvware.com",
		icon: "mail",
		ariaLabel: $localize`:@@socials.email.aria:Send an email directly`,
	},
	WHATSAPP,
]
