import { Controller, Post, Body, Req, Res, Get, Query } from "@nestjs/common"
import { PinoLogger } from "nestjs-pino"
import type { CookieOptions, Request, Response } from "express"

import { LoginDto } from "./dto/auth.dto.js"

import { FRONTEND_URL, IS_PRODUCTION } from "../../common/constants/config.js"

import { AuthService } from "./auth.service.js"

const COOKIE_MAX_AGE_MILLIS = 1000 * 60 * 60 * 24 // 24 hours
const OAUTH_COOKIE_MAX_AGE_MILLIS = 1000 * 60 * 10 // 10 minutes

const COOKIE_OPTIONS: CookieOptions = {
	httpOnly: true,
	sameSite: IS_PRODUCTION ? "strict" : "lax",
	secure: IS_PRODUCTION,
	maxAge: COOKIE_MAX_AGE_MILLIS,
}

const OAUTH_COOKIE = "oauthVerifier"

const OAUTH_COOKIE_OPTIONS: CookieOptions = {
	httpOnly: true,
	sameSite: "lax",
	secure: IS_PRODUCTION,
	maxAge: OAUTH_COOKIE_MAX_AGE_MILLIS,
	path: "/api/auth/google",
}

@Controller("api/auth")
export class AuthController {
	constructor(
		private readonly authService: AuthService,
		private readonly logger: PinoLogger
	) {
		this.logger.setContext(AuthController.name)
	}

	@Post("login")
	async login(
		@Body() dto: LoginDto,
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response
	) {
		this.logger.info({ email: dto.email }, "auth - user login attempt")

		const ip = req.ip || req.socket.remoteAddress
		const result = await this.authService.login(dto, ip)

		res.cookie("loginToken", result.accessToken, COOKIE_OPTIONS)

		return { data: result.user, message: "Login successful" }
	}

	@Get("google")
	async googleLogin(@Res() res: Response) {
		this.logger.info("auth - google login started")

		const { url, verifier } = await this.authService.startGoogleLogin()

		res.cookie(OAUTH_COOKIE, verifier, OAUTH_COOKIE_OPTIONS)
		res.redirect(url)
	}

	@Get("google/callback")
	async googleCallback(
		@Query("code") code: string | undefined,
		@Req() req: Request,
		@Res() res: Response
	) {
		const verifier = req.cookies?.[OAUTH_COOKIE]

		res.clearCookie(OAUTH_COOKIE, { path: OAUTH_COOKIE_OPTIONS.path })

		if (!code || !verifier) return res.redirect(`${FRONTEND_URL}/login/?error=google`)

		try {
			const accessToken = await this.authService.finishGoogleLogin(code, verifier)

			res.cookie("loginToken", accessToken, COOKIE_OPTIONS)
			this.logger.info("auth - google login successful")

			return res.redirect(`${FRONTEND_URL}/admin/`)
		} catch (err) {
			this.logger.warn({ err }, "auth - google login failed")

			return res.redirect(`${FRONTEND_URL}/login/?error=google`)
		}
	}

	@Post("logout")
	async logout(@Res({ passthrough: true }) res: Response) {
		this.logger.info("auth - user logout")

		res.clearCookie("loginToken")

		return { message: "Logged out successfully" }
	}

	@Get("me")
	async getMe(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
		const token = req.cookies?.["loginToken"]

		if (!token) {
			this.logger.info("auth - user cookie check: guest (no token)")
			return { data: null, message: "Guest user" }
		}
		try {
			const user = await this.authService.validateSession(token)

			if (!user) {
				this.logger.info("auth - user cookie check: invalid / expired token")

				res.clearCookie("loginToken")
				return { data: null, message: "Session expired" }
			}
			this.logger.info({ userId: user.id }, "auth - user cookie check: valid User")

			return { data: user, message: "User restored" }
		} catch (err) {
			this.logger.error({ err }, "Failed to restore user session")

			res.clearCookie("loginToken")

			return { data: null, message: "Session invalid" }
		}
	}
}
