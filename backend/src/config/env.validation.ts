import { plainToInstance, Type } from "class-transformer"
import {
	IsEnum,
	IsNumber,
	IsString,
	IsUrl,
	IsEmail,
	IsNotEmpty,
	validateSync,
	IsUUID,
} from "class-validator"

enum Environment {
	Development = "development",
	Production = "production",
	Test = "test",
}

class EnvironmentVariables {
	@IsEnum(Environment)
	NODE_ENV: Environment = Environment.Development

	@Type(() => Number)
	@IsNumber()
	PORT: number = 3030

	@IsString()
	@IsNotEmpty({ message: "RESEND_API_KEY is missing" })
	RESEND_API_KEY: string

	@IsEmail({}, { message: "SENDER_MAIL_ADDRESS must be a valid email string" })
	SENDER_MAIL_ADDRESS: string

	@IsEmail({}, { message: "NOREPLY_MAIL_ADDRESS must be a valid email string" })
	NOREPLY_MAIL_ADDRESS: string

	@IsEmail({}, { message: "RECEIVER_EMAIL_ADDRESS must be a valid email string" })
	RECEIVER_EMAIL_ADDRESS: string

	@IsUrl({}, { message: "R2_ENDPOINT must be a valid connection string" })
	R2_ENDPOINT: string

	@IsString()
	@IsNotEmpty({ message: "R2_ACCESS_KEY_ID is missing" })
	R2_ACCESS_KEY_ID: string

	@IsString()
	@IsNotEmpty({ message: "R2_SECRET_ACCESS_KEY is missing" })
	R2_SECRET_ACCESS_KEY: string

	@IsUrl({}, { message: "R2_PUBLIC_URL must be a valid connection string" })
	R2_PUBLIC_URL: string

	@IsString()
	@IsNotEmpty({ message: "CLOUDINARY_CLOUD_NAME is missing" })
	CLOUDINARY_CLOUD_NAME: string

	@IsString()
	@IsNotEmpty({ message: "CLOUDINARY_API_KEY is missing" })
	CLOUDINARY_API_KEY: string

	@IsString()
	@IsNotEmpty({ message: "CLOUDINARY_API_SECRET is missing" })
	CLOUDINARY_API_SECRET: string

	@IsString()
	@IsNotEmpty({ message: "TURNSTILE_SECRET_KEY is missing" })
	TURNSTILE_SECRET_KEY: string

	@IsString()
	@IsNotEmpty({ message: "GITHUB_ACTIONS_TOKEN is missing" })
	GITHUB_ACTIONS_TOKEN: string

	@IsString()
	@IsNotEmpty({ message: "SUPABASE_URL is missing" })
	SUPABASE_URL: string

	@IsString()
	@IsNotEmpty({ message: "SUPABASE_SECRET_KEY is missing" })
	SUPABASE_SECRET_KEY: string

	@IsUUID("all", { message: "ADMIN_USER_ID must be your Supabase user id" })
	ADMIN_USER_ID: string

	@IsString()
	@IsNotEmpty({ message: "GOOGLE_CLIENT_ID is missing" })
	GOOGLE_CLIENT_ID: string

	@IsString()
	@IsNotEmpty({ message: "GOOGLE_CLIENT_SECRET is missing" })
	GOOGLE_CLIENT_SECRET: string
}

export function validateEnv(config: Record<string, unknown>) {
	const validatedConfig = plainToInstance(EnvironmentVariables, config, {
		enableImplicitConversion: true,
	})

	const errors = validateSync(validatedConfig, { skipMissingProperties: false })

	if (errors.length > 0) throw new Error(errors.toString())

	return validatedConfig
}
