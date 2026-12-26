import { Provider } from "@nestjs/common"
import { ConfigService } from "@nestjs/config"
import { createClient, SupabaseClient } from "@supabase/supabase-js"

const OAUTH_STORAGE_KEY = "oauth"

export const OAUTH_VERIFIER_KEY = `${OAUTH_STORAGE_KEY}-code-verifier`

export const SUPABASE_CLIENT = "SUPABASE_CLIENT"

export function createServerClient(configService: ConfigService): SupabaseClient {
	const supabaseUrl = configService.getOrThrow<string>("SUPABASE_URL")

	const supabaseKey = configService.getOrThrow<string>("SUPABASE_SECRET_KEY")

	return createClient(supabaseUrl, supabaseKey, {
		auth: {
			persistSession: false,
			autoRefreshToken: false,
			detectSessionInUrl: false,
		},
	})
}

export function createOAuthClient(
	configService: ConfigService,
	store: Map<string, string>
): SupabaseClient {
	return createClient(
		configService.getOrThrow<string>("SUPABASE_URL"),
		configService.getOrThrow<string>("SUPABASE_SECRET_KEY"),
		{
			auth: {
				flowType: "pkce",
				storageKey: OAUTH_STORAGE_KEY,
				persistSession: true,
				autoRefreshToken: false,
				detectSessionInUrl: false,
				storage: {
					getItem: (key) => store.get(key) ?? null,
					setItem: (key, value) => {
						store.set(key, value)
					},
					removeItem: (key) => {
						store.delete(key)
					},
				},
			},
		}
	)
}

export const SupabaseProvider: Provider = {
	provide: SUPABASE_CLIENT,
	inject: [ConfigService],
	useFactory: createServerClient,
}
