import { IsEmail, IsNotEmpty, IsString, Matches } from "class-validator"

export class LoginDto {
	@IsEmail()
	@IsNotEmpty()
	email: string

	@IsString()
	@IsNotEmpty()
	password: string

	@IsString()
	@IsNotEmpty()
	turnstileToken: string
}

export class MfaCodeDto {
	@Matches(/^\d{6}$/)
	code: string
}
