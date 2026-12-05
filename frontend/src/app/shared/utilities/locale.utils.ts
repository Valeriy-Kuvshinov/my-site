import { SupportedLanguage, TextDirection } from "../interfaces/locale"
import { LANGUAGES } from "../constants/languages"
import { SITE_URL } from "../constants/util"

export function localizeUrl(locale: string, path: string): string {
	const prefix = locale === "en" ? "" : `/${locale}`

	return `${SITE_URL}${prefix}${path}`
}

export function getLanguageDir(code: SupportedLanguage): TextDirection {
	return LANGUAGES.find((lang) => lang.code === code)?.dir ?? "ltr"
}
