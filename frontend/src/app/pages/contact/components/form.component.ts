import {
	Component,
	inject,
	ViewChild,
	signal,
	OnInit,
	Input,
	computed,
	ElementRef,
	afterRenderEffect,
	output,
	viewChild,
	Injector,
} from "@angular/core"
import { FormBuilder, Validators, ReactiveFormsModule, FormControl } from "@angular/forms"
import { NgxTurnstileModule, NgxTurnstileComponent } from "ngx-turnstile"
import { RouterLink } from "@angular/router"

import { ContactFormData } from "@/shared/interfaces/form"

import { environment } from "@environments/environment"

import { MailService } from "@/core/services/api/mail/mail.service"

import { FocusInvalidDirective } from "@/shared/directives/focus-invalid.directive"

import { InputAreaComponent } from "@/shared/components/form/input-area/input-area.component"
import { SelectAreaComponent } from "@/shared/components/form/select-area/select-area.component"
import { SvgIconComponent } from "@/shared/components/icon/icon.component"
import { LoadingComponent } from "@/shared/components/loading/loading.component"

const NAME_PATTERN = /^[\p{L}\p{M}\s'.-]+$/u
const TITLE_PATTERN = /^[\p{L}\p{M}\p{N}\s.\-!?']+$/u
const MESSAGE_PATTERN = /^[\p{L}\p{M}\p{N}\s.\-!?@#$',*;:]+$/u

@Component({
	selector: "form[app-contact-form]",
	standalone: true,
	imports: [
		RouterLink,
		ReactiveFormsModule,
		NgxTurnstileModule,
		InputAreaComponent,
		SelectAreaComponent,
		SvgIconComponent,
		LoadingComponent,
	],
	hostDirectives: [FocusInvalidDirective],
	templateUrl: "./form.html",
	styleUrl: "./form.css",
	host: {
		class: "grid layout-row w-full gap-4",
		"(submit)": "onSubmit($event)",
	},
})
export class ContactFormComponent implements OnInit {
	private readonly fb = inject(FormBuilder)
	private readonly mailService = inject(MailService)
	private readonly host = inject<ElementRef<HTMLFormElement>>(ElementRef)
	private readonly injector = inject(Injector)

	@Input({ required: true }) formValues!: ContactFormData

	@ViewChild(NgxTurnstileComponent) turnstileRef!: NgxTurnstileComponent

	private readonly sendErrorRef = viewChild<ElementRef<HTMLElement>>("sendErrorRef")

	readonly sent = output<void>()

	protected readonly TURNSTILE_KEY = environment.turnstilePublicKey

	readonly isProcessing = signal(false)
	readonly turnstileToken = signal<string | null>(null)

	protected readonly sendFailed = signal(false)

	readonly isFormBusy = computed(() => this.isProcessing())

	readonly form = this.fb.nonNullable.group({
		name: [
			"",
			[
				Validators.required,
				Validators.minLength(2),
				Validators.maxLength(32),
				Validators.pattern(NAME_PATTERN),
			],
		],
		email: [
			"",
			[
				Validators.required,
				Validators.email,
				Validators.minLength(5),
				Validators.maxLength(64),
			],
		],
		title: [
			"",
			[
				Validators.required,
				Validators.minLength(3),
				Validators.maxLength(64),
				Validators.pattern(TITLE_PATTERN),
			],
		],
		requestType: ["", [Validators.required, Validators.minLength(1), Validators.maxLength(32)]],
		message: [
			"",
			[
				Validators.required,
				Validators.minLength(15),
				Validators.maxLength(600),
				Validators.pattern(MESSAGE_PATTERN),
			],
		],
		consent: [false, Validators.requiredTrue],
		language: ["en", Validators.required],
	})

	constructor() {
		afterRenderEffect(() => this.sendErrorRef()?.nativeElement.focus())
	}

	ngOnInit() {
		this.form.patchValue(this.formValues)
	}

	getInputControl(name: keyof typeof this.form.controls): FormControl {
		return this.form.controls[name]
	}

	getErrorMessage(controlName: keyof typeof this.form.controls): string | null {
		const control = this.form.controls[controlName]

		if (!control.touched || !control.errors) return null

		if (control.errors["required"] || control.errors["requiredTrue"]) {
			return $localize`:@@contact.form.error.required:Required field`
		}
		if (control.errors["minlength"]) return $localize`:@@contact.form.error.minlength:Too short`

		if (control.errors["maxlength"]) return $localize`:@@contact.form.error.maxlength:Too long`

		if (control.errors["email"]) return $localize`:@@contact.form.error.email:Invalid format`

		if (control.errors["pattern"]) {
			return $localize`:@@contact.form.error.pattern:Invalid characters`
		}
		return $localize`:@@contact.form.error.invalid:Invalid input`
	}

	get isSendDisabled(): boolean {
		return this.form.invalid || this.isFormBusy() || !this.turnstileToken()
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
		this.sendFailed.set(false)

		const formData: ContactFormData = {
			...this.form.getRawValue(),
			turnstileToken: token,
			language: this.formValues.language as ContactFormData["language"],
		}
		try {
			await this.mailService.sendContactMail(formData)

			this.sent.emit()
		} catch {
			this.sendFailed.set(true)
		} finally {
			this.isProcessing.set(false)
			this.turnstileToken.set(null)
			this.turnstileRef.reset()
		}
	}
}
