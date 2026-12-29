import { Inject, Injectable, UnauthorizedException } from "@nestjs/common"
import { ConfigService } from "@nestjs/config"
import { SupabaseClient, User } from "@supabase/supabase-js"

import { LoginDto } from "./dto/auth.dto.js"

import { IS_PRODUCTION } from "../../common/constants/config.js"
import { GoogleOAuthConfig } from "../../common/interfaces/user.js"

import { createGoogleAuthRequest, exchangeGoogleCode } from "./google-oauth.js"

import { TurnstileService } from "../../infrastructure/cloudflare/turnstile.service.js"
import {
	createServerClient,
	SUPABASE_CLIENT,
} from "../../infrastructure/supabase/supabase.provider.js"

interface MfaChallengeResponse {
	id: string
}

interface MfaVerifyResponse {
	access_token: string
	user: User
}

const OAUTH_CALLBACK_URL = IS_PRODUCTION
	? "https://kuvware.com/api/auth/google/callback"
	: "http://localhost:3030/api/auth/google/callback"

@Injectable()
export class AuthService {
	constructor(
		@Inject(SUPABASE_CLIENT) private readonly supabase: SupabaseClient,
		private readonly configService: ConfigService,
		private readonly turnstileService: TurnstileService
	) {}

	async login(dto: LoginDto, ip?: string) {
		await this.turnstileService.verify(dto.turnstileToken, ip)

		const loginClient = createServerClient(this.configService)

		const { data, error } = await loginClient.auth.signInWithPassword({
			email: dto.email,
			password: dto.password,
		})

		if (error || !data.session) throw new UnauthorizedException("Invalid credentials")

		return {
			user: this.toAuthUser(data.session.user, false),
			accessToken: data.session.access_token,
		}
	}

	startGoogleLogin() {
		return createGoogleAuthRequest(this.googleConfig)
	}

	async finishGoogleLogin(code: string, verifier: string) {
		const idToken = await exchangeGoogleCode(this.googleConfig, code, verifier)

		const client = createServerClient(this.configService)

		const { data, error } = await client.auth.signInWithIdToken({
			provider: "google",
			token: idToken,
		})

		if (error || !data.session) throw new UnauthorizedException("Google sign-in failed")

		return data.session.access_token
	}

	async validateSession(token: string) {
		const { data, error } = await this.supabase.auth.getUser(token)

		if (error || !data.user) return null

		const { data: jwt } = await this.supabase.auth.getClaims(token)

		return this.toAuthUser(data.user, jwt?.claims.aal === "aal2")
	}

	async verifyMfa(token: string, code: string) {
		const { data } = await this.supabase.auth.getUser(token)

		const factor = data.user?.factors?.find((f) => f.status === "verified")

		if (!factor) throw new UnauthorizedException("No authenticator set up")

		const challenge = await this.gotrue<MfaChallengeResponse>(
			token,
			`factors/${factor.id}/challenge`
		)
		const session = await this.gotrue<MfaVerifyResponse>(token, `factors/${factor.id}/verify`, {
			challenge_id: challenge.id,
			code,
		})
		return { user: this.toAuthUser(session.user, true), accessToken: session.access_token }
	}

	private get googleConfig(): GoogleOAuthConfig {
		return {
			clientId: this.configService.getOrThrow<string>("GOOGLE_CLIENT_ID"),
			clientSecret: this.configService.getOrThrow<string>("GOOGLE_CLIENT_SECRET"),
			redirectUri: OAUTH_CALLBACK_URL,
		}
	}

	private toAuthUser(user: User, verified: boolean) {
		return { id: user.id, email: user.email, verified }
	}

	private async gotrue<T>(token: string, path: string, body: object = {}): Promise<T> {
		const url = `${this.configService.getOrThrow<string>("SUPABASE_URL")}/auth/v1/${path}`

		const res = await fetch(url, {
			method: "POST",
			headers: {
				apikey: this.configService.getOrThrow<string>("SUPABASE_SECRET_KEY"),
				Authorization: `Bearer ${token}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify(body),
		})

		if (!res.ok) throw new UnauthorizedException("Verification failed")

		return (await res.json()) as T
	}
}
