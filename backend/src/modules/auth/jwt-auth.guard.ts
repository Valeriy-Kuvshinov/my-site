import {
	CanActivate,
	ExecutionContext,
	Inject,
	Injectable,
	UnauthorizedException,
} from "@nestjs/common"
import { SupabaseClient } from "@supabase/supabase-js"
import { PinoLogger } from "nestjs-pino"
import type { Request } from "express"

import { SUPABASE_CLIENT } from "../../infrastructure/supabase/supabase.provider.js"

const UNAUTHORIZED_MESSAGE = "Invalid or missing authentication token"

@Injectable()
export class JwtAuthGuard implements CanActivate {
	constructor(
		@Inject(SUPABASE_CLIENT) private readonly supabase: SupabaseClient,
		private readonly logger: PinoLogger
	) {
		this.logger.setContext(JwtAuthGuard.name)
	}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const req = context.switchToHttp().getRequest<Request>()
		const token = req.cookies?.["loginToken"]

		if (!token) {
			this.logger.warn("Unauthorized attempt blocked: no token")
			throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)
		}
		// Checks the signature against the project's public keys (fetched once, then cached) and the expiry
		const { data, error } = await this.supabase.auth.getClaims(token)

		if (error || !data) {
			this.logger.warn({ err: error }, "Unauthorized attempt blocked: invalid token")
			throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)
		}
		return true
	}
}
