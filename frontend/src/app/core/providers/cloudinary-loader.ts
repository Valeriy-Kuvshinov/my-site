import { ImageLoaderConfig } from "@angular/common"

export function cloudinaryLoader(config: ImageLoaderConfig): string {
	const { src, width } = config

	if (!src.includes("res.cloudinary.com")) return src

	const params = ["f_auto", "q_auto:best"]

	if (width) {
		params.push(`c_limit`)
		params.push(`w_${width}`)
	}
	const splitPoint = "/upload/"
	const parts = src.split(splitPoint)

	if (parts.length < 2) return src

	return `${parts[0]}${splitPoint}${params.join(",")}/${parts[1]}`
}
