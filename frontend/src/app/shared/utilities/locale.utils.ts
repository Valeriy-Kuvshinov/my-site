import { SITE_URL } from "../constants/util"

export function localizeUrl(locale: string, path: string): string {
	const prefix = locale === "en" ? "" : `/${locale}`

	return `${SITE_URL}${prefix}${path}`
}
