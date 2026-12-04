import {
	Controller,
	Get,
	InternalServerErrorException,
	Param,
	ParseIntPipe,
	NotFoundException,
	Post,
	Body,
	Put,
	Delete,
	Query,
	UseGuards,
	UseInterceptors,
	UploadedFile,
	BadRequestException,
} from "@nestjs/common"
import { PinoLogger } from "nestjs-pino"
import { FileInterceptor } from "@nestjs/platform-express"

import { PortfolioItemDto, PortfolioQueryDto, UploadImageDto } from "./dto/portfolio.dto.js"

import { JwtAuthGuard } from "../auth/jwt-auth.guard.js"

import { PortfolioService } from "./portfolio.service.js"
import { PortfolioMediaService } from "./portfolio-media.service.js"

interface UploadedImage {
	buffer: Buffer
	originalname: string
}

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024

const ALLOWED_IMAGE_TYPES = ["image/avif", "image/png", "image/jpeg", "image/webp", "image/gif"]

@Controller("api/portfolio")
export class PortfolioController {
	constructor(
		private readonly portfolioService: PortfolioService,
		private readonly portfolioMediaService: PortfolioMediaService,
		private readonly logger: PinoLogger
	) {
		this.logger.setContext(PortfolioController.name)
	}

	@Get()
	async getAll(@Query() query: PortfolioQueryDto) {
		this.logger.info(
			{ search: query.search, tech: query.technologies },
			"Fetching portfolio items"
		)
		try {
			const items = await this.portfolioService.getAll(query.search, query.technologies)
			return { data: items, message: "Portfolio items fetched successfully" }
		} catch (err) {
			this.logger.error({ err }, "Failed to get portfolio items")
			throw new InternalServerErrorException("Failed to fetch portfolio items")
		}
	}

	@Get(":id")
	async getById(@Param("id", ParseIntPipe) id: number) {
		this.logger.info({ id }, "Fetching portfolio item by id")
		try {
			const item = await this.portfolioService.getById(id)

			if (!item) throw new NotFoundException(`Portfolio item ${id} not found`)

			return { data: item, message: "Item fetched successfully" }
		} catch (err) {
			if (err instanceof NotFoundException) throw err

			this.logger.error({ err, id }, "Failed to get portfolio item")
			throw new InternalServerErrorException("Failed to fetch portfolio item")
		}
	}

	@UseGuards(JwtAuthGuard)
	@Post("add")
	async add(@Body() dto: PortfolioItemDto) {
		this.logger.info({ title: dto.title.en }, "Creating new portfolio item")
		try {
			const savedItem = await this.portfolioService.save(dto)
			return { data: savedItem, message: "Portfolio item created successfully" }
		} catch (err) {
			this.logger.error({ err, title: dto.title.en }, "Failed to add portfolio item")
			throw new InternalServerErrorException("Failed to add portfolio item")
		}
	}

	@UseGuards(JwtAuthGuard)
	@Put("update/:id")
	async update(@Param("id", ParseIntPipe) id: number, @Body() dto: PortfolioItemDto) {
		this.logger.info({ id }, "Updating portfolio item")
		try {
			const existingItem = await this.portfolioService.getById(id)

			if (!existingItem) throw new NotFoundException(`Portfolio item ${id} not found`)

			const updatedItem = await this.portfolioService.save({ ...dto, id })

			return { data: updatedItem, message: "Portfolio item updated successfully" }
		} catch (err) {
			if (err instanceof NotFoundException) throw err

			this.logger.error({ err, id }, "Failed to update portfolio item")
			throw new InternalServerErrorException("Failed to update portfolio item")
		}
	}

	@UseGuards(JwtAuthGuard)
	@Delete("delete/:id")
	async remove(@Param("id", ParseIntPipe) id: number) {
		this.logger.info({ id }, "Removing portfolio item")
		try {
			const existingItem = await this.portfolioService.getById(id)

			if (!existingItem) throw new NotFoundException(`Portfolio item ${id} not found`)

			await this.portfolioService.remove(id)

			return { message: "Portfolio item successfully removed" }
		} catch (err) {
			if (err instanceof NotFoundException) throw err

			this.logger.error({ err, id }, "Failed to remove portfolio item")
			throw new InternalServerErrorException("Failed to remove portfolio item")
		}
	}

	@UseGuards(JwtAuthGuard)
	@Post("upload-image")
	@UseInterceptors(
		FileInterceptor("file", {
			limits: { fileSize: MAX_IMAGE_SIZE_BYTES, files: 1 },
			fileFilter: (_req, file, callback) => {
				if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) callback(null, true)
				else {
					const message = "Invalid format. Only AVIF, PNG, JPEG, WEBP and GIF are allowed"
					callback(new BadRequestException(message), false)
				}
			},
		})
	)
	async uploadImage(
		@UploadedFile() file: UploadedImage | undefined,
		@Body() dto: UploadImageDto
	) {
		if (!file) throw new BadRequestException("No file uploaded")

		try {
			const url = await this.portfolioMediaService.uploadImage(
				file.buffer,
				file.originalname,
				dto.variant
			)
			return { data: { url }, message: "Image uploaded successfully" }
		} catch (err) {
			this.logger.error({ err, variant: dto.variant }, "Failed to upload image")
			throw new InternalServerErrorException("Failed to upload image")
		}
	}

	/** Dry run unless called with ?dryRun=false */
	@UseGuards(JwtAuthGuard)
	@Post("cleanup-media")
	async cleanupMedia(@Query("dryRun") dryRun?: string) {
		try {
			const result = await this.portfolioMediaService.cleanupOrphanedMedia(dryRun !== "false")

			const message = result.dryRun ? "Dry run, nothing was deleted" : "Cleanup finished"

			return { data: result, message }
		} catch (err) {
			this.logger.error({ err }, "Manual media cleanup failed")
			throw new InternalServerErrorException("Media cleanup failed")
		}
	}
}
