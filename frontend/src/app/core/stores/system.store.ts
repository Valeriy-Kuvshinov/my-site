import { isPlatformBrowser } from "@angular/common"
import {
	DestroyRef,
	DOCUMENT,
	inject,
	Injectable,
	LOCALE_ID,
	PLATFORM_ID,
	signal,
} from "@angular/core"

import { SupportedLanguage } from "@/shared/interfaces/locale"
import { A11yPreferences } from "@/shared/interfaces/system"

import { getLanguageDir } from "@/shared/utilities/locale.utils"

type DeviceType = "mobile" | "tablet" | "desktop"

interface FlashMessage {
	title: string
	msg: string
	type: "success" | "error"
}

const DISPLAY_TIMEOUT_MILLIS = 8 * 1000
const ANNOUNCE_DELAY_MILLIS = 100

@Injectable({
	providedIn: "root",
})
export class SystemStore {
	private readonly platformId = inject(PLATFORM_ID)
	private readonly destroyRef = inject(DestroyRef)
	private readonly document = inject(DOCUMENT)

	// DEVICE STATE
	readonly deviceType = signal<DeviceType>("desktop")

	// LOCALE STATE
	readonly currentLanguage = signal<SupportedLanguage>(inject(LOCALE_ID) as SupportedLanguage)

	// FLASH MESSAGE STATE
	readonly message = signal<FlashMessage | null>(null)
	readonly a11yAnnouncement = signal<string>("")
	readonly a11yUrgency = signal<"polite" | "assertive">("polite")

	private timeoutId: ReturnType<typeof setTimeout> | null = null
	private announceTimeoutId: ReturnType<typeof setTimeout> | null = null

	// MODAL STATE
	readonly activeModals = signal<string[]>([])
	readonly modalValues = signal<Record<string, unknown>>({})
	readonly modalFunctions = signal<Record<string, () => void>>({})

	private readonly modalTriggers = new Map<string, HTMLElement>()

	// ACCESSIBILITY STATE
	readonly a11yPreferences = signal<A11yPreferences>({
		pauseMotion: false,
		dyslexiaFont: false,
		readingMask: false,
		hideMedia: false,
		highlightLinks: false,
		highContrast: false,
		grayscaleView: false,
		textScale: 0,
		lineHeight: 0,
		letterSpacing: 0,
		wordSpacing: 0,
	})

	constructor() {
		this.initDeviceTypeSync()
		this.initLanguageSync()
	}

	private initDeviceTypeSync() {
		if (isPlatformBrowser(this.platformId)) {
			const handleResize = () => {
				const width = window.innerWidth

				if (width <= 480) this.deviceType.set("mobile")
				else if (width <= 900) this.deviceType.set("tablet")
				else this.deviceType.set("desktop")
			}
			handleResize()

			window.addEventListener("resize", handleResize)

			this.destroyRef.onDestroy(() => {
				window.removeEventListener("resize", handleResize)
			})
		}
	}

	private initLanguageSync() {
		this.applyDocumentLanguageAttributes(this.currentLanguage())
	}

	private applyDocumentLanguageAttributes(lang: SupportedLanguage) {
		const htmlTag = this.document.documentElement
		htmlTag.lang = lang
		htmlTag.dir = getLanguageDir(lang)
	}

	// FLASH MESSAGES
	// =====================================
	showSuccess(title: string, msg: string) {
		this.setFlashMessage({ title, msg, type: "success" })
	}

	showError(title: string, msg: string) {
		this.setFlashMessage({ title, msg, type: "error" })
	}

	private setFlashMessage(msgObj: FlashMessage) {
		if (this.timeoutId) clearTimeout(this.timeoutId)

		this.message.set(msgObj)

		this.setA11yAnnouncement(
			`${msgObj.title}: ${msgObj.msg}`,
			msgObj.type === "error" ? "assertive" : "polite"
		)

		if (msgObj.type === "success" && isPlatformBrowser(this.platformId)) {
			this.timeoutId = setTimeout(() => this.closeFlashMessage(), DISPLAY_TIMEOUT_MILLIS)
		}
	}

	closeFlashMessage() {
		if (this.timeoutId) clearTimeout(this.timeoutId)

		this.message.set(null)
	}

	// MODALS
	// =====================================
	openModal(modalId: string, value?: unknown, action?: () => void) {
		const trigger = this.document.activeElement as HTMLElement | null

		if (trigger && trigger !== this.document.body) this.modalTriggers.set(modalId, trigger)

		this.activeModals.update((modals) => [...modals, modalId])

		if (value !== undefined) {
			this.modalValues.update((values) => ({ ...values, [modalId]: value }))
		}
		if (action) this.modalFunctions.update((funcs) => ({ ...funcs, [modalId]: action }))
	}

	closeModal(modalId: string) {
		this.activeModals.update((modals) => modals.filter((id) => id !== modalId))

		this.modalValues.update((values) => {
			const newValues = { ...values }
			delete newValues[modalId]
			return newValues
		})
		this.modalFunctions.update((funcs) => {
			const newFuncs = { ...funcs }
			delete newFuncs[modalId]
			return newFuncs
		})

		const trigger = this.modalTriggers.get(modalId)
		this.modalTriggers.delete(modalId)

		if (!trigger?.isConnected) return

		setTimeout(() => {
			const active = this.document.activeElement

			if (!active || active === this.document.body) trigger.focus()
		})
	}

	closeAllModals() {
		this.activeModals.set([])
		this.modalValues.set({})
		this.modalFunctions.set({})
		this.modalTriggers.clear()
	}

	getModalValue<T>(modalId: string): T | undefined {
		return this.modalValues()[modalId] as T | undefined
	}

	// ACCESSIBILITY
	// =====================================
	setA11yAnnouncement(msg: string, urgency: "polite" | "assertive" = "polite") {
		if (this.announceTimeoutId) clearTimeout(this.announceTimeoutId)

		this.a11yAnnouncement.set("")
		this.a11yUrgency.set(urgency)

		if (!isPlatformBrowser(this.platformId)) return

		this.announceTimeoutId = setTimeout(
			() => this.a11yAnnouncement.set(msg),
			ANNOUNCE_DELAY_MILLIS
		)
	}

	updateA11yPreference<K extends keyof A11yPreferences>(key: K, value: A11yPreferences[K]) {
		this.a11yPreferences.update((prefs) => ({ ...prefs, [key]: value }))
	}

	toggleColorMode(mode: "highContrast" | "grayscaleView") {
		this.a11yPreferences.update((prefs) => {
			const nextValue = !prefs[mode]

			if (mode === "highContrast") {
				return {
					...prefs,
					highContrast: nextValue,
					grayscaleView: nextValue ? false : prefs.grayscaleView,
				}
			} else {
				return {
					...prefs,
					grayscaleView: nextValue,
					highContrast: nextValue ? false : prefs.highContrast,
				}
			}
		})
	}

	resetA11yPreferences() {
		let hardwareMotion = false

		if (isPlatformBrowser(this.platformId)) {
			hardwareMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
		}
		this.a11yPreferences.set({
			pauseMotion: hardwareMotion,
			dyslexiaFont: false,
			readingMask: false,
			hideMedia: false,
			highlightLinks: false,
			highContrast: false,
			grayscaleView: false,
			textScale: 0,
			lineHeight: 0,
			letterSpacing: 0,
			wordSpacing: 0,
		})
	}
}
