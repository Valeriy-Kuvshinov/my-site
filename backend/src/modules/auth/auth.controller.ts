import { Controller, Post, Body, Req, Res, Get, Query } from "@nestjs/common"
import { Throttle } from "@nestjs/throttler"
import { PinoLogger } from "nestjs-pino"
import type { CookieOptions, Request, Response } from "express"

import { LoginDto, MfaCodeDto } from "./dto/auth.dto.js"

import { IS_PRODUCTION } from "../../common/constants/config.js"

import { AuthService } from "./auth.service.js"

const COOKIE_TTL_MILLIS = 1000 * 60 * 60 // 1 hour
const OAUTH_COOKIE_TTL_MILLIS = 1000 * 60 * 10 // 10 minutes
const MFA_TTL_MILLIS = 1000 * 60 // 1 minute

const COOKIE_OPTIONS: CookieOptions = {
	httpOnly: true,
	sameSite: IS_PRODUCTION ? "strict" : "lax",
	secure: IS_PRODUCTION,
	maxAge: COOKIE_TTL_MILLIS,
}

const OAUTH_COOKIE = "googleOAuth"

const OAUTH_COOKIE_OPTIONS: CookieOptions = {
	httpOnly: true,
	sameSite: "lax", // must survive the redirect back from Google
	secure: IS_PRODUCTION,
	maxAge: OAUTH_COOKIE_TTL_MILLIS,
	path: "/api/auth/google",
}

const FRONTEND_URL = IS_PRODUCTION ? "https://kuvware.com" : "http://localhost:4200"

const LOGIN_URL = `${FRONTEND_URL}/login/`
const LOGIN_ERROR_URL = `${LOGIN_URL}?error=google`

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
	googleLogin(@Res() res: Response) {
		this.logger.info("auth - google login started")

		const { url, state, verifier } = this.authService.startGoogleLogin()

		// state: CSRF check for the callback, verifier: PKCE proof for the code exchange
		res.cookie(OAUTH_COOKIE, `${state}.${verifier}`, OAUTH_COOKIE_OPTIONS)
		res.redirect(url)
	}

	@Get("google/callback")
	async googleCallback(
		@Query("code") code: string | undefined,
		@Query("state") state: string | undefined,
		@Req() req: Request,
		@Res() res: Response
	) {
		const [savedState, verifier] = String(req.cookies?.[OAUTH_COOKIE] ?? "").split(".")

		res.clearCookie(OAUTH_COOKIE, { path: OAUTH_COOKIE_OPTIONS.path })

		if (!code || !state || state !== savedState || !verifier) {
			return res.redirect(LOGIN_ERROR_URL)
		}
		try {
			const accessToken = await this.authService.finishGoogleLogin(code, verifier)

			res.cookie("loginToken", accessToken, COOKIE_OPTIONS)
			this.logger.info("auth - google login successful")

			return res.redirect(LOGIN_URL)
		} catch (err) {
			this.logger.warn({ err }, "auth - google login failed")

			return res.redirect(LOGIN_ERROR_URL)
		}
	}

	@Post("mfa/verify")
	@Throttle({ default: { limit: 5, ttl: MFA_TTL_MILLIS } })
	async verifyMfa(
		@Body() dto: MfaCodeDto,
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response
	) {
		const result = await this.authService.verifyMfa(req.cookies?.["loginToken"] ?? "", dto.code)

		res.cookie("loginToken", result.accessToken, COOKIE_OPTIONS)
		this.logger.info("auth - mfa verified")

		return { data: result.user, message: "Verified" }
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
