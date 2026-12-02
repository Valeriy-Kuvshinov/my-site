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

const REQUEST_TYPES = ["Q&A", "Suggestion", "Bug Report", "Work", "Accessibility", "Other"]

export class ContactFormDto {
	@IsString()
	@MinLength(3)
	@MaxLength(30)
	@Matches(/^[a-zA-Z\s'.-]+$/, { message: "Name contains invalid characters" })
	name: string

	@IsEmail()
	@MinLength(5)
	@MaxLength(64)
	email: string

	@IsString()
	@MinLength(3)
	@MaxLength(64)
	@Matches(/^[a-zA-Z0-9\s.\-!?']+$/, { message: "Title contains invalid characters" })
	title: string

	@IsString()
	@IsIn(REQUEST_TYPES, { message: "Invalid request type" })
	requestType: string

	@IsString()
	@MinLength(15)
	@MaxLength(600)
	@Matches(/^[a-zA-Z0-9\s.\-!?@#$',*;:]+$/, { message: "Message contains invalid characters" })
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
