export const IS_PRODUCTION = process.env.NODE_ENV === "production"

export const FRONTEND_URL = IS_PRODUCTION ? "https://kuvware.com" : "http://localhost:4200"

export const OAUTH_CALLBACK_URL = IS_PRODUCTION
	? "https://kuvware.com/api/auth/google/callback"
	: "http://localhost:3030/api/auth/google/callback"
