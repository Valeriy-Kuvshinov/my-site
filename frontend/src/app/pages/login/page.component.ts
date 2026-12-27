import { afterNextRender, Component, computed, inject, signal, ViewChild } from "@angular/core"
import { FormControl, Validators, FormBuilder, ReactiveFormsModule } from "@angular/forms"
import { ActivatedRoute, Router } from "@angular/router"
import { Meta } from "@angular/platform-browser"
import { NgxTurnstileComponent } from "ngx-turnstile"
import { Location } from "@angular/common"
import { filter } from "rxjs"
import { takeUntilDestroyed } from "@angular/core/rxjs-interop"

import { LoginCredentials } from "@/shared/interfaces/user"

import { environment } from "@environments/environment"

import { AuthService } from "@/core/services/api/auth/auth.service"

import { FocusInvalidDirective } from "@/shared/directives/focus-invalid.directive"

import { InputAreaComponent } from "@/shared/components/form/input-area/input-area.component"
import { LoadingComponent } from "@/shared/components/loading/loading.component"
import { SvgIconComponent } from "@/shared/components/icon/icon.component"

@Component({
	selector: "main[app-login-page]",
	standalone: true,
	imports: [
		ReactiveFormsModule,
		InputAreaComponent,
		NgxTurnstileComponent,
		LoadingComponent,
		FocusInvalidDirective,
		SvgIconComponent,
	],
	templateUrl: "./page.html",
	styleUrl: "./page.css",
	host: {
		id: "main-content",
		class: "min-h-svh w-h-full block",
	},
})
export default class PageComponent {
	private readonly meta = inject(Meta)
	private readonly router = inject(Router)
	private readonly fb = inject(FormBuilder)
	private readonly authService = inject(AuthService)

	@ViewChild(NgxTurnstileComponent) turnstileRef!: NgxTurnstileComponent

	protected readonly TURNSTILE_KEY = environment.turnstilePublicKey
	protected readonly googleLoginUrl = `${environment.apiUrl}auth/google`

	readonly isProcessing = signal(false)
	readonly turnstileToken = signal<string | null>(null)

	protected readonly loginError = signal<string | null>(null)

	protected readonly isAuthInitializing = this.authService.isAuthInitializing
	protected readonly needsCode = this.authService.needsCode

	readonly isFormBusy = computed(() => this.isProcessing() || this.authService.isLoggingIn())

	protected readonly form = this.fb.nonNullable.group({
		email: ["", [Validators.required, Validators.email]],
		password: ["", [Validators.required, Validators.minLength(6)]],
	})

	protected readonly codeForm = this.fb.nonNullable.group({
		code: ["", [Validators.required, Validators.pattern(/^\d{6}$/)]],
	})

	constructor() {
		this.meta.updateTag({ name: "robots", content: "noindex" })

		if (inject(ActivatedRoute).snapshot.queryParamMap.get("error") === "google") {
			this.loginError.set("Google sign-in failed")

			const location = inject(Location)
			afterNextRender(() => location.replaceState("/login/"))
		}
		// auto-submit once MFA code inserted
		this.codeForm.valueChanges
			.pipe(
				filter(() => this.codeForm.valid),
				takeUntilDestroyed()
			)
			.subscribe(() => void this.onVerify())
	}

	getInputControl(name: keyof typeof this.form.controls): FormControl {
		return this.form.controls[name]
	}

	getErrorMessage(controlName: keyof typeof this.form.controls): string | null {
		const control = this.form.controls[controlName]

		if (!control.touched || !control.errors) return null

		if (control.errors["required"]) return "Required field"

		if (control.errors["email"]) return "Invalid format"

		if (control.errors["minlength"]) return "Too short"

		return "Invalid input"
	}

	get codeError(): string | null {
		const control = this.codeForm.controls.code

		if (!control.touched || !control.errors) return null

		return control.errors["required"] ? "Required field" : "Must be 6 digits"
	}

	get isSendDisabled(): boolean {
		return this.form.invalid || this.isFormBusy() || !this.turnstileToken()
	}

	get isVerifyDisabled(): boolean {
		return this.codeForm.invalid || this.isProcessing()
	}

	onTurnstileResolved(token: string | null) {
		this.turnstileToken.set(token)
	}

	// error or expire
	onTurnstileInvalid() {
		this.turnstileToken.set(null)
	}

	async onSubmit(event?: Event) {
		event?.preventDefault()

		if (this.isFormBusy()) return

		const token = this.turnstileToken()

		if (this.form.invalid || !token) {
			this.form.markAllAsTouched()
			return
		}
		this.isProcessing.set(true)
		this.loginError.set(null)

		const formData: LoginCredentials = {
			...this.form.getRawValue(),
			turnstileToken: token,
		}
		try {
			await this.authService.login(formData)
		} catch (err) {
			this.loginError.set(err instanceof Error ? err.message : "")
		} finally {
			this.isProcessing.set(false)
			this.turnstileToken.set(null)
			this.turnstileRef?.reset()
		}
	}

	async onVerify(event?: Event) {
		event?.preventDefault()

		if (this.isProcessing()) return

		if (this.codeForm.invalid) {
			this.codeForm.markAllAsTouched()
			return
		}
		this.isProcessing.set(true)
		this.loginError.set(null)

		try {
			await this.authService.verifyMfa(this.codeForm.getRawValue().code)
			await this.router.navigate(["/admin/"])
		} catch (err) {
			this.loginError.set(err instanceof Error ? err.message : "")
			this.codeForm.reset()
		} finally {
			this.isProcessing.set(false)
		}
	}
}
