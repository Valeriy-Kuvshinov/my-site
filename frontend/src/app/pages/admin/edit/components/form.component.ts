import {
	Component,
	computed,
	effect,
	inject,
	input,
	output,
	signal,
	untracked,
} from "@angular/core"
import {
	AbstractControl,
	FormBuilder,
	FormControl,
	FormGroup,
	ReactiveFormsModule,
	ValidationErrors,
	Validators,
} from "@angular/forms"

import { LocalizedString, SupportedLanguage } from "@/shared/interfaces/locale"
import { PortfolioEntity, PortfolioMediaEntity } from "@/shared/interfaces/portfolio"
import { IconName } from "@/shared/components/icon/icon.map"
import { TECHNOLOGIES } from "@/shared/constants/technologies"
import { LANGUAGES } from "@/shared/constants/languages"

import { SystemStore } from "@/core/stores/system.store"

import { InputAreaComponent } from "@/shared/components/form/input-area/input-area.component"
import { SvgIconComponent } from "@/shared/components/icon/icon.component"
import { ImageUploaderComponent } from "./subcomponents/image-uploader.component"

type LocalizedForm = FormGroup<Record<SupportedLanguage, FormControl<string>>>

type MediaForm = FormGroup<{
	desktopSrc: FormControl<string>
	mobileSrc: FormControl<string>
	alt: LocalizedForm
}>

type FormStep = "content" | "details" | "media"

type TextFieldKey = "title" | "description" | "note"

interface TextField {
	key: TextFieldKey
	label: string
	icon: IconName
	type: "text" | "textarea"
	maxLength: number
	isRequired: boolean
}

const STEPS: { id: FormStep; label: string }[] = [
	{ id: "content", label: "Content" },
	{ id: "details", label: "Details" },
	{ id: "media", label: "Media" },
]

const TEXT_FIELDS: TextField[] = [
	{ key: "title", label: "Title", icon: "title", type: "text", maxLength: 80, isRequired: true },
	{
		key: "description",
		label: "Description",
		icon: "description",
		type: "textarea",
		maxLength: 1000,
		isRequired: true,
	},
	{
		key: "note",
		label: "Note",
		icon: "info",
		type: "textarea",
		maxLength: 400,
		isRequired: false,
	},
]

const MAX_MEDIA_ITEMS = 5

const URL_PATTERN = /^https?:\/\/\S+\.\S+$/

function allOrNone(control: AbstractControl): ValidationErrors | null {
	const values: string[] = Object.values(control.value as LocalizedString)

	const filledCount = values.filter((value) => value.trim()).length

	return filledCount === 0 || filledCount === values.length ? null : { allOrNone: true }
}

@Component({
	selector: "form[app-portfolio-form]",
	standalone: true,
	imports: [ReactiveFormsModule, InputAreaComponent, SvgIconComponent, ImageUploaderComponent],
	templateUrl: "./form.html",
	styleUrl: "./form.css",
	host: {
		class: "grid layout-row w-full gap-8",
		"(submit)": "onSubmit($event)",
	},
})
export class PortfolioFormComponent {
	private readonly fb = inject(FormBuilder)
	private readonly store = inject(SystemStore)

	readonly item = input<PortfolioEntity | null>(null)
	readonly isSaving = input(false)

	readonly save = output<PortfolioEntity>()
	readonly deleteRequested = output<void>()

	protected readonly LANGUAGES = LANGUAGES
	protected readonly STEPS = STEPS
	protected readonly TEXT_FIELDS = TEXT_FIELDS
	protected readonly MAX_MEDIA_ITEMS = MAX_MEDIA_ITEMS

	protected readonly step = signal<FormStep>("content")

	protected readonly stepIndex = computed(() => STEPS.findIndex(({ id }) => id === this.step()))

	protected readonly form = this.fb.nonNullable.group({
		title: this.createLocalizedGroup(),
		description: this.createLocalizedGroup(),
		note: this.createLocalizedGroup(false),
		linkUrl: ["", Validators.pattern(URL_PATTERN)],
		githubUrl: ["", Validators.pattern(URL_PATTERN)],
		isOpenSource: [false],
		technologies: [[] as string[], Validators.required],
		media: this.fb.array<MediaForm>([], Validators.required),
	})

	constructor() {
		effect(() => {
			const item = this.item()

			untracked(() => this.fillForm(item))
		})
	}

	private createLocalizedGroup(isRequired = true): LocalizedForm {
		const validators = isRequired ? [Validators.required] : []

		return this.fb.nonNullable.group(
			{ en: ["", validators], ru: ["", validators], he: ["", validators] },
			isRequired ? {} : { validators: allOrNone }
		)
	}

	private createMediaGroup(media?: PortfolioMediaEntity): MediaForm {
		const group = this.fb.nonNullable.group({
			desktopSrc: ["", Validators.required],
			mobileSrc: [""],
			alt: this.createLocalizedGroup(),
		})
		if (media) {
			group.patchValue({
				desktopSrc: media.desktopSrc,
				mobileSrc: media.mobileSrc ?? "",
				alt: media.alt,
			})
		}
		return group
	}

	private fillForm(item: PortfolioEntity | null) {
		const { media } = this.form.controls

		this.form.reset()
		this.step.set("content")
		media.clear()

		const mediaList = item?.media.length ? item.media : [undefined]

		for (const entry of mediaList) media.push(this.createMediaGroup(entry))

		if (!item) return

		this.form.patchValue({
			title: item.title,
			description: item.description,
			note: item.note ?? undefined,
			linkUrl: item.linkUrl ?? "",
			githubUrl: item.githubUrl ?? "",
			isOpenSource: item.isOpenSource,
			technologies: [...item.technologies],
		})
	}

	private getStepControls(step: FormStep): AbstractControl[] {
		const { controls } = this.form

		const stepControls: Record<FormStep, AbstractControl[]> = {
			content: [controls.title, controls.description, controls.note],
			details: [controls.linkUrl, controls.githubUrl, controls.technologies],
			media: [controls.media],
		}
		return stepControls[step]
	}

	protected isStepInvalid(step: FormStep): boolean {
		return this.getStepControls(step).some((control) => control.invalid && control.touched)
	}

	protected goToStep(offset: -1 | 1) {
		const next = STEPS[this.stepIndex() + offset]

		if (next) this.step.set(next.id)
	}

	protected getError(control: AbstractControl): string | null {
		if (!control.touched || !control.errors) return null

		if (control.errors["required"]) return "Required field"

		if (control.errors["pattern"]) return "Must be a full URL, like https://example.com"

		return "Invalid input"
	}

	protected getTextControl(key: TextFieldKey, lang: SupportedLanguage): FormControl<string> {
		return this.form.controls[key].controls[lang]
	}

	protected getTextError(key: TextFieldKey, lang: SupportedLanguage): string | null {
		const group = this.form.controls[key]
		const control = group.controls[lang]

		if (group.touched && group.errors?.["allOrNone"] && !control.value.trim()) {
			return "Fill in every language, or none"
		}
		return this.getError(control)
	}

	protected getTechOptions(): string[] {
		const extra = this.form.controls.technologies.value.filter(
			(tech) => !TECHNOLOGIES.includes(tech)
		)
		return [...TECHNOLOGIES, ...extra]
	}

	protected hasTech(tech: string): boolean {
		return this.form.controls.technologies.value.includes(tech)
	}

	protected toggleTech(tech: string) {
		const control = this.form.controls.technologies
		const current = control.value

		control.setValue(
			current.includes(tech) ? current.filter((value) => value !== tech) : [...current, tech]
		)
		control.markAsTouched()
	}

	protected setImage(control: FormControl<string>, url: string) {
		control.setValue(url)
		control.markAsTouched()
		control.markAsDirty()
	}

	protected addMedia() {
		const { media } = this.form.controls

		if (media.length < MAX_MEDIA_ITEMS) media.push(this.createMediaGroup())
	}

	protected removeMedia(index: number) {
		const { media } = this.form.controls

		if (media.length > 1) media.removeAt(index)
	}

	protected moveMedia(index: number, offset: -1 | 1) {
		const { media } = this.form.controls

		const group = media.at(index)

		media.removeAt(index)
		media.insert(index + offset, group)
	}

	onSubmit(event: Event) {
		event.preventDefault()

		if (this.isSaving()) return

		if (this.form.invalid) {
			this.form.markAllAsTouched()

			const firstInvalid = STEPS.find(({ id }) => this.isStepInvalid(id))

			if (firstInvalid) this.step.set(firstInvalid.id)

			this.store.showError("Missing Fields", "Fix the highlighted fields before saving.")

			return
		}
		this.save.emit(this.toEntity())
	}

	private toEntity(): PortfolioEntity {
		const value = this.form.getRawValue()

		const hasNote = Boolean(value.note.en.trim())

		return {
			title: value.title,
			description: value.description,
			note: hasNote ? value.note : null,
			linkUrl: value.linkUrl.trim() || null,
			githubUrl: value.githubUrl.trim() || null,
			isOpenSource: value.isOpenSource,
			technologies: value.technologies,
			media: value.media.map(({ desktopSrc, mobileSrc, alt }) => ({
				desktopSrc,
				mobileSrc: mobileSrc || undefined,
				alt,
			})),
		}
	}
}
