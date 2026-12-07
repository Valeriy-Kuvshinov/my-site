import { Module } from "@nestjs/common"

import { TurnstileModule } from "../../infrastructure/cloudflare/turnstile.module.js"
import { SupabaseModule } from "../../infrastructure/supabase/supabase.module.js"

import { AuthService } from "./auth.service.js"

import { AuthController } from "./auth.controller.js"

@Module({
	imports: [SupabaseModule, TurnstileModule],
	controllers: [AuthController],
	providers: [AuthService],
})
export class AuthModule {}
