import { IconName } from "../components/icon/icon.map"

export type SupportedLanguage = "en" | "ru" | "he"

export type TextDirection = "ltr" | "rtl"

export type LocalizedString = Record<SupportedLanguage, string>

export interface LanguageOption {
	code: SupportedLanguage
	label: string
	icon: IconName
	dir: TextDirection
}
