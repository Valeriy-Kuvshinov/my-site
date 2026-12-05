import {
	Component,
	ChangeDetectionStrategy,
	Input,
	output,
	signal,
	computed,
	effect,
	inject,
} from "@angular/core"
import { ReactiveFormsModule, FormControl, Validators } from "@angular/forms"
import { toSignal, takeUntilDestroyed } from "@angular/core/rxjs-interop"
import { Router, ActivatedRoute } from "@angular/router"
import { debounceTime, distinctUntilChanged } from "rxjs"

import { TECHNOLOGIES } from "@/shared/constants/technologies"

import { SvgIconComponent } from "@/shared/components/icon/icon.component"

const SEARCH_DEBOUNCE_MILLIS = 500

export function injectPortfolioFilters() {
	const router = inject(Router)
	const route = inject(ActivatedRoute)

	const queryMap = toSignal(route.queryParamMap)

	const searchTerm = computed(() => queryMap()?.get("title") || "")

	const selectedTechs = computed(() => {
		const techStr = queryMap()?.get("tech")

		return techStr ? techStr.split(",") : []
	})

	const searchControl = new FormControl(searchTerm(), {
		nonNullable: true,
		validators: [Validators.maxLength(80)],
	})

	const updateQuery = (queryParams: Record<string, string | null>) => {
		router.navigate([], {
			relativeTo: route,
			queryParams,
			queryParamsHandling: "merge",
			replaceUrl: true,
		})
	}

	searchControl.valueChanges
		.pipe(debounceTime(SEARCH_DEBOUNCE_MILLIS), distinctUntilChanged(), takeUntilDestroyed())
		.subscribe((term) => {
			if (searchControl.valid) updateQuery({ title: term || null })
		})

	effect(() => {
		const urlTerm = searchTerm()

		if (searchControl.value !== urlTerm) searchControl.setValue(urlTerm, { emitEvent: false })
	})

	const toggleTech = (tech: string | null) => {
		let newTechs: string[] = []

		if (tech !== null) {
			const current = selectedTechs()

			newTechs = current.includes(tech)
				? current.filter((value) => value !== tech)
				: [...current, tech]
		}
		updateQuery({ tech: newTechs.length > 0 ? newTechs.join(",") : null })
	}

	return { searchControl, searchTerm, selectedTechs, toggleTech }
}

@Component({
	selector: "app-portfolio-filters",
	standalone: true,
	imports: [ReactiveFormsModule, SvgIconComponent],
	templateUrl: "./filters.html",
	styleUrl: "./filters.css",
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: "flex flex-col items-center gap-6 w-full",
	},
})
export class PortfolioFiltersComponent {
	@Input({ required: true }) searchControl!: FormControl
	@Input({ required: true }) selectedTechs: string[] = []

	techToggled = output<string | null>()

	protected readonly techFilters = TECHNOLOGIES

	protected readonly isFiltersExpanded = signal(false)

	protected readonly visibleTechFilters = computed(() => {
		if (this.isFiltersExpanded()) return this.techFilters

		return this.techFilters.slice(0, 9)
	})

	toggleFiltersExpand() {
		this.isFiltersExpanded.update((v) => !v)
	}

	onTechClick(tech: string | null) {
		this.techToggled.emit(tech)
	}
}
