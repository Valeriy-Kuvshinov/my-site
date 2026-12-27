export interface LoginCredentials {
	email: string
	password: string
	turnstileToken: string
}

export interface AuthUser {
	id: string
	email?: string
	role?: string
}

export interface GoogleOAuthConfig {
	clientId: string
	clientSecret: string
	redirectUri: string
}

export interface GoogleAuthRequest {
	url: string
	state: string
	verifier: string
}
