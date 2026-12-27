import { Injectable, inject, signal } from "@angular/core"

import { AuthUser, LoginCredentials } from "@/shared/interfaces/user"

import { toErrorMessage } from "@/shared/utilities/error.utils"

import { SystemStore } from "@/core/stores/system.store"

import { HttpService } from "../http.service"

const AUTH_ENDPOINT = "auth"

@Injectable({
	providedIn: "root",
})
export class AuthService {
	private readonly http = inject(HttpService)
	private readonly store = inject(SystemStore)

	private readonly _currentUser = signal<AuthUser | null>(null)
	private readonly _needsCode = signal<boolean>(false)
	private readonly _isInitializing = signal<boolean>(true)
	private readonly _isLoggingIn = signal<boolean>(false)
	private readonly _isLoggingOut = signal<boolean>(false)

	// only set after the authenticator code, so it always means "fully logged in"
	readonly currentUser = this._currentUser.asReadonly()
	readonly needsCode = this._needsCode.asReadonly()
	readonly isAuthInitializing = this._isInitializing.asReadonly()
	readonly isLoggingIn = this._isLoggingIn.asReadonly()
	readonly isLoggingOut = this._isLoggingOut.asReadonly()

	constructor() {
		this.restoreSession()
	}

	private setUser(user: AuthUser | null): void {
		this._currentUser.set(user?.verified ? user : null)
		this._needsCode.set(user?.verified === false)
	}

	private async restoreSession(): Promise<void> {
		try {
			const response = await this.http.get<AuthUser>(`${AUTH_ENDPOINT}/me`)
			this.setUser(response.data || null)
		} catch {
			this.setUser(null)
		} finally {
			this._isInitializing.set(false)
		}
	}

	async login(credentials: LoginCredentials): Promise<void> {
		this._isLoggingIn.set(true)
		try {
			const response = await this.http.post<AuthUser>(`${AUTH_ENDPOINT}/login`, credentials)

			if (!response.data) throw new Error("No user data received")

			this.setUser(response.data)
		} finally {
			this._isLoggingIn.set(false)
		}
	}

	async verifyMfa(code: string): Promise<void> {
		const response = await this.http.post<AuthUser>(`${AUTH_ENDPOINT}/mfa/verify`, { code })

		if (!response.data) throw new Error("No user data received")

		this.setUser(response.data)
	}

	async logout(): Promise<void> {
		this._isLoggingOut.set(true)
		try {
			await this.http.post<void>(`${AUTH_ENDPOINT}/logout`)

			this.setUser(null)

			this.store.showSuccess("Logged Out", "See you later!")
		} catch (error) {
			this.store.showError("Logout Failed", toErrorMessage(error))
		} finally {
			this._isLoggingOut.set(false)
		}
	}
}
