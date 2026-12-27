import { createHash, randomBytes } from "node:crypto"

import { GoogleOAuthConfig, GoogleAuthRequest } from "../../common/interfaces/user.js"

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
const TOKEN_URL = "https://oauth2.googleapis.com/token"

const randomString = () => randomBytes(32).toString("base64url")

export function createGoogleAuthRequest(config: GoogleOAuthConfig): GoogleAuthRequest {
	const state = randomString()
	const verifier = randomString()
	const challenge = createHash("sha256").update(verifier).digest("base64url")

	const params = new URLSearchParams({
		client_id: config.clientId,
		redirect_uri: config.redirectUri,
		response_type: "code",
		scope: "openid email",
		state,
		code_challenge: challenge,
		code_challenge_method: "S256",
		prompt: "select_account",
	})
	return { url: `${AUTH_URL}?${params}`, state, verifier }
}

export async function exchangeGoogleCode(
	config: GoogleOAuthConfig,
	code: string,
	verifier: string
): Promise<string> {
	const res = await fetch(TOKEN_URL, {
		method: "POST",
		headers: { "Content-Type": "application/x-www-form-urlencoded" },
		body: new URLSearchParams({
			code,
			client_id: config.clientId,
			client_secret: config.clientSecret,
			redirect_uri: config.redirectUri,
			grant_type: "authorization_code",
			code_verifier: verifier,
		}),
	})
	if (!res.ok) throw new Error(`Google token exchange failed: ${res.status}`)

	const { id_token } = (await res.json()) as { id_token: string }

	return id_token
}
