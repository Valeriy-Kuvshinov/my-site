import { Injectable, Inject, UnauthorizedException } from "@nestjs/common"
import { ConfigService } from "@nestjs/config"
import { SupabaseClient } from "@supabase/supabase-js"

import { LoginDto } from "./dto/auth.dto.js"

import { OAUTH_CALLBACK_URL } from "../../common/constants/config.js"

import { TurnstileService } from "../../infrastructure/cloudflare/turnstile.service.js"
import {
	createOAuthClient,
	createServerClient,
	OAUTH_VERIFIER_KEY,
	SUPABASE_CLIENT,
} from "../../infrastructure/supabase/supabase.provider.js"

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
			user: {
				id: data.session.user.id,
				email: data.session.user.email,
			},
			accessToken: data.session.access_token,
		}
	}

	async startGoogleLogin() {
		const store = new Map<string, string>()
		const client = createOAuthClient(this.configService, store)

		const { data, error } = await client.auth.signInWithOAuth({
			provider: "google",
			options: { redirectTo: OAUTH_CALLBACK_URL, skipBrowserRedirect: true },
		})
		const verifier = store.get(OAUTH_VERIFIER_KEY)

		if (error || !data.url || !verifier) {
			throw new UnauthorizedException("Could not start Google sign-in")
		}
		return { url: data.url, verifier }
	}

	async finishGoogleLogin(code: string, verifier: string) {
		const client = createOAuthClient(
			this.configService,
			new Map([[OAUTH_VERIFIER_KEY, verifier]])
		)

		const { data, error } = await client.auth.exchangeCodeForSession(code)

		if (error || !data.session) throw new UnauthorizedException("Google sign-in failed")

		if (data.session.user.id !== this.configService.getOrThrow<string>("ADMIN_USER_ID")) {
			throw new UnauthorizedException("Not the admin account")
		}
		return data.session.access_token
	}

	async validateSession(token: string) {
		const { data, error } = await this.supabase.auth.getUser(token)

		if (error || !data?.user) return null

		return {
			id: data.user.id,
			email: data.user.email,
		}
	}
}
