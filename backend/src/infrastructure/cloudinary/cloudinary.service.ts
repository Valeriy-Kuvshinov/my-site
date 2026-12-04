import { Injectable } from "@nestjs/common"
import { ConfigService } from "@nestjs/config"
import { PinoLogger } from "nestjs-pino"
import { v2 as cloudinary } from "cloudinary"

interface CloudinaryAsset {
	publicId: string
	createdAt: string
}

interface FolderPage {
	resources: { public_id: string; resource_type: string; created_at: string }[]
	next_cursor?: string
}

const MAX_LIST_RESULTS = 500
const MAX_DELETE_BATCH = 100

@Injectable()
export class CloudinaryService {
	constructor(
		configService: ConfigService,
		private readonly logger: PinoLogger
	) {
		this.logger.setContext(CloudinaryService.name)

		cloudinary.config({
			cloud_name: configService.getOrThrow<string>("CLOUDINARY_CLOUD_NAME"),
			api_key: configService.getOrThrow<string>("CLOUDINARY_API_KEY"),
			api_secret: configService.getOrThrow<string>("CLOUDINARY_API_SECRET"),
			secure: true,
		})
	}

	/**
	 * Uploads an image as AVIF into a Media Library folder, with the folder in its public ID
	 * (e.g. "portfolio/desktop/noffty-desktop-3f9a1c"). Returns its URL.
	 */
	uploadImage(buffer: Buffer, folder: string, name: string): Promise<string> {
		return new Promise((resolve, reject) => {
			const uploadStream = cloudinary.uploader.upload_stream(
				{
					// dynamic folders: the folder and the public ID are set separately
					asset_folder: folder,
					public_id: `${folder}/${name}`,
					resource_type: "image",
					format: "avif",
				},
				(error, result) => {
					if (result) resolve(result.secure_url)
					else reject(error ?? new Error("Cloudinary upload failed"))
				}
			)
			uploadStream.end(buffer)
		})
	}

	/** Lists the images in one Media Library folder (not its subfolders) */
	async listImages(folder: string): Promise<CloudinaryAsset[]> {
		const assets: CloudinaryAsset[] = []

		let nextCursor: string | undefined = undefined

		do {
			const page: FolderPage = await cloudinary.api.resources_by_asset_folder(folder, {
				max_results: MAX_LIST_RESULTS,
				next_cursor: nextCursor,
			})
			for (const resource of page.resources) {
				if (resource.resource_type !== "image") continue

				assets.push({ publicId: resource.public_id, createdAt: resource.created_at })
			}
			nextCursor = page.next_cursor
		} while (nextCursor)

		this.logger.debug({ folder, count: assets.length }, "Listed Cloudinary folder")

		return assets
	}

	async deleteImages(publicIds: string[]): Promise<void> {
		for (let i = 0; i < publicIds.length; i += MAX_DELETE_BATCH) {
			await cloudinary.api.delete_resources(publicIds.slice(i, i + MAX_DELETE_BATCH), {
				resource_type: "image",
				type: "upload",
			})
		}
	}
}

export function extractPublicId(url: string): string | null {
	const match = /\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i.exec(url)

	return match ? match[1] : null
}
