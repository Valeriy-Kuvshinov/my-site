import {
	IsString,
	MinLength,
	MaxLength,
	Matches,
	IsEmail,
	IsBoolean,
	Equals,
	IsIn,
} from "class-validator"

const REQUEST_TYPES = [
	"Project inquiry",
	"Job opportunity",
	"Accessibility audit",
	"Screen reader tutoring",
	"Other",
]

const NAME_PATTERN = /^[\p{L}\p{M}\s'.-]+$/u
const TITLE_PATTERN = /^[\p{L}\p{M}\p{N}\s.\-!?']+$/u
const MESSAGE_PATTERN = /^[\p{L}\p{M}\p{N}\s.\-!?@#$',*;:]+$/u

export class ContactFormDto {
	@IsString()
	@MinLength(2)
	@MaxLength(32)
	@Matches(NAME_PATTERN, { message: "Name contains invalid characters" })
	name: string

	@IsEmail()
	@MinLength(5)
	@MaxLength(64)
	email: string

	@IsString()
	@MinLength(3)
	@MaxLength(64)
	@Matches(TITLE_PATTERN, { message: "Title contains invalid characters" })
	title: string

	@IsString()
	@IsIn(REQUEST_TYPES, { message: "Invalid request type" })
	requestType: string

	@IsString()
	@MinLength(15)
	@MaxLength(600)
	@Matches(MESSAGE_PATTERN, { message: "Message contains invalid characters" })
	message: string

	@IsBoolean()
	@Equals(true, { message: "Explicit privacy policy consent is legally required." })
	consent: boolean

	@IsString()
	turnstileToken: string

	@IsString()
	@IsIn(["en", "ru", "he"], { message: "Language must be en, ru, or he" })
	language: "en" | "ru" | "he"
}
