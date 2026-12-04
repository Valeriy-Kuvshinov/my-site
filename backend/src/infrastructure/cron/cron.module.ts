import { Module } from "@nestjs/common"

import { SupabaseModule } from "../supabase/supabase.module.js"
import { PortfolioModule } from "../../modules/portfolio/portfolio.module.js"

import { CronService } from "./cron.service.js"

@Module({
	imports: [SupabaseModule, PortfolioModule],
	providers: [CronService],
})
export class CronModule {}
