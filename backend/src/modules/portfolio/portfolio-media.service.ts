import { Injectable } from "@nestjs/common"
import { PinoLogger } from "nestjs-pino"
import { randomBytes } from "node:crypto"

import { IMAGE_VARIANTS, ImageVariant } from "./dto/portfolio.dto.js"

import { PortfolioService } from "./portfolio.service.js"
import {
	CloudinaryService,
	extractPublicId,
} from "../../infrastructure/cloudinary/cloudinary.service.js"

const MAIN_FOLDER_NAME = "portfolio"
const MAX_NAME_LENGTH = 40

const GRACE_PERIOD_MILLIS = 1000 * 60 * 60 * 24

export interface CleanupResult {
	dryRun: boolean
	scanned: number
	orphans: string[]
}

function getFolder(variant: ImageVariant): string {
	return `${MAIN_FOLDER_NAME}/${variant}`
}

function toImageName(originalName: string): string {
	const base = originalName
		.replace(/\.[^.]*$/, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.slice(0, MAX_NAME_LENGTH)
		.replace(/^-+|-+$/g, "")

	return `${base || "image"}-${randomBytes(3).toString("hex")}`
}

@Injectable()
export class PortfolioMediaService {
	constructor(
		private readonly portfolioService: PortfolioService,
		private readonly cloudinaryService: CloudinaryService,
		private readonly logger: PinoLogger
	) {
		this.logger.setContext(PortfolioMediaService.name)
	}

	async uploadImage(
		buffer: Buffer,
		originalName: string,
		variant: ImageVariant
	): Promise<string> {
		const folder = getFolder(variant)
		const name = toImageName(originalName)

		this.logger.info({ folder, name }, "Uploading portfolio image")

		return this.cloudinaryService.uploadImage(buffer, folder, name)
	}

	async cleanupOrphanedMedia(dryRun = false): Promise<CleanupResult> {
		const usedIds = await this.getUsedPublicIds()

		if (usedIds.size === 0) throw new Error("No image references found in the database")

		const folderAssets = await Promise.all(
			IMAGE_VARIANTS.map((variant) => this.cloudinaryService.listImages(getFolder(variant)))
		)
		const assets = folderAssets.flat()

		// If nothing in the folders matches the database, IDs are being read wrong: stop instead of deleting everything
		const matchedCount = assets.filter((asset) => usedIds.has(asset.publicId)).length

		if (assets.length > 0 && matchedCount === 0) {
			throw new Error("No folder image matches the database")
		}
		const cutoff = Date.now() - GRACE_PERIOD_MILLIS

		const orphans = assets
			.filter((asset) => !usedIds.has(asset.publicId) && Date.parse(asset.createdAt) < cutoff)
			.map((asset) => asset.publicId)

		if (!dryRun && orphans.length > 0) await this.cloudinaryService.deleteImages(orphans)

		this.logger.info(
			{ dryRun, scanned: assets.length, orphans },
			"Portfolio media cleanup finished"
		)
		return { dryRun, scanned: assets.length, orphans }
	}

	private async getUsedPublicIds(): Promise<Set<string>> {
		const media = await this.portfolioService.getAllMedia()

		const ids = media
			.flatMap((item) => [item.desktopSrc, item.mobileSrc])
			.filter((url): url is string => Boolean(url))
			.map(extractPublicId)
			.filter((id): id is string => id !== null)

		return new Set(ids)
	}
}
