import { Type } from "class-transformer"
import {
	IsString,
	IsNotEmpty,
	ValidateNested,
	IsUrl,
	IsOptional,
	IsBoolean,
	MaxLength,
	IsArray,
	ArrayMaxSize,
	ArrayMinSize,
	IsIn,
} from "class-validator"

import { LocalizedString } from "../../../common/interfaces/locale.js"
import { PortfolioEntity, PortfolioMediaEntity } from "../../../common/interfaces/portfolio.js"

import { LocalizedStringDto } from "../../../common/dto/locale.dto.js"

export const IMAGE_VARIANTS = ["desktop", "mobile"] as const

export type ImageVariant = (typeof IMAGE_VARIANTS)[number]

const URL_OPTIONS = { protocols: ["http", "https"], require_protocol: true }

export class UploadImageDto {
	@IsIn(IMAGE_VARIANTS, { message: "variant must be desktop or mobile" })
	variant: ImageVariant
}

export class PortfolioMediaDto implements PortfolioMediaEntity {
	@IsUrl(URL_OPTIONS) desktopSrc: string

	@IsUrl(URL_OPTIONS)
	@IsOptional()
	mobileSrc?: string

	@ValidateNested()
	@Type(() => LocalizedStringDto)
	@IsNotEmpty()
	alt: LocalizedStringDto
}

export class PortfolioItemDto {
	@ValidateNested()
	@Type(() => LocalizedStringDto)
	@IsNotEmpty()
	title: LocalizedStringDto

	@ValidateNested()
	@Type(() => LocalizedStringDto)
	@IsNotEmpty()
	description: LocalizedStringDto

	@IsArray()
	@ArrayMinSize(1)
	@ArrayMaxSize(5)
	@ValidateNested({ each: true })
	@Type(() => PortfolioMediaDto)
	media: PortfolioMediaDto[]

	@IsUrl(URL_OPTIONS)
	@IsOptional()
	linkUrl?: string

	@IsUrl(URL_OPTIONS)
	@IsOptional()
	githubUrl?: string

	@ValidateNested()
	@Type(() => LocalizedStringDto)
	@IsOptional()
	note?: LocalizedStringDto

	@IsBoolean()
	@IsOptional()
	isOpenSource: boolean = false

	@IsArray()
	@ArrayMinSize(1, { message: "Add at least one technology" })
	@ArrayMaxSize(20)
	@IsString({ each: true })
	@IsNotEmpty({ each: true })
	@MaxLength(40, { each: true })
	technologies: string[]
}

export class PortfolioQueryDto {
	@IsString()
	@IsOptional()
	@MaxLength(80, { message: "Search query is too long" })
	search?: string

	@IsString()
	@IsOptional()
	@MaxLength(200, { message: "Technologies filter is too long" })
	technologies?: string
}

// Data Mappers (Snake Case <-> Camel Case)
// ===============================
interface dbRow {
	id: number
	title: LocalizedString
	description: LocalizedString
	media: PortfolioMediaEntity[]
	link_url?: string
	github_url?: string
	note?: LocalizedString
	is_open_source: boolean
	technologies: string[]
	created_at: string
}

export function mapDbToEntity(row: dbRow): PortfolioEntity {
	const {
		id,
		title,
		description,
		media,
		link_url,
		github_url,
		note,
		is_open_source,
		technologies,
		created_at,
	} = row

	return {
		id: id,
		title: title,
		description: description,
		media: media,
		linkUrl: link_url,
		githubUrl: github_url,
		note: note,
		isOpenSource: is_open_source,
		technologies: technologies,
		createdAt: created_at,
	}
}

export function mapEntityToDb(entity: Partial<PortfolioEntity>): Partial<dbRow> {
	const {
		title,
		description,
		media,
		linkUrl,
		githubUrl,
		note,
		isOpenSource,
		technologies,
		createdAt,
	} = entity

	return {
		title: title,
		description: description,
		media: media,
		link_url: linkUrl,
		github_url: githubUrl,
		note: note,
		is_open_source: isOpenSource,
		technologies: technologies,
		created_at: createdAt,
	}
}
