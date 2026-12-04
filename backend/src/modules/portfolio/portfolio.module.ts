import { Module } from "@nestjs/common"
import { CacheModule } from "@nestjs/cache-manager"

import { SupabaseModule } from "../../infrastructure/supabase/supabase.module.js"
import { CloudinaryModule } from "../../infrastructure/cloudinary/cloudinary.module.js"

import { PortfolioService } from "./portfolio.service.js"
import { PortfolioMediaService } from "./portfolio-media.service.js"

import { PortfolioController } from "./portfolio.controller.js"

const CACHE_TTL_MILLIS = 1000 * 60 * 15

@Module({
	imports: [
		SupabaseModule,
		CloudinaryModule,
		CacheModule.register({
			ttl: CACHE_TTL_MILLIS,
			max: 100,
		}),
	],
	controllers: [PortfolioController],
	providers: [PortfolioService, PortfolioMediaService],
	exports: [PortfolioMediaService],
})
export class PortfolioModule {}
