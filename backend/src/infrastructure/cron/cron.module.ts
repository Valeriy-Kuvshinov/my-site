import { Module } from "@nestjs/common"

import { SupabaseModule } from "../supabase/supabase.module.js"

import { CronService } from "./cron.service.js"

@Module({
	imports: [SupabaseModule],
	providers: [CronService],
})
export class CronModule {}
