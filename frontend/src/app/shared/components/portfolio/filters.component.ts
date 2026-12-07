import { Component, ChangeDetectionStrategy, signal, computed, effect, inject } from "@angular/core"
import { ReactiveFormsModule, FormControl, Validators } from "@angular/forms"
import { toSignal, takeUntilDestroyed } from "@angular/core/rxjs-interop"
import { Router, ActivatedRoute } from "@angular/router"
import { debounceTime, distinctUntilChanged } from "rxjs"

import { TECHNOLOGIES } from "@/shared/constants/technologies"

import { SvgIconComponent } from "@/shared/components/icon/icon.component"

const SEARCH_DEBOUNCE_MILLIS = 500

// Pages read the filters straight from the URL; only the component writes them
export function injectPortfolioQuery() {
	const queryMap = toSignal(inject(ActivatedRoute).queryParamMap)

	const searchTerm = computed(() => queryMap()?.get("title") || "")

	const selectedTechs = computed(() => {
		const techStr = queryMap()?.get("tech")

		return techStr ? techStr.split(",") : []
	})

	return { searchTerm, selectedTechs }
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
	private readonly router = inject(Router)
	private readonly route = inject(ActivatedRoute)

	private readonly query = injectPortfolioQuery()

	protected readonly selectedTechs = this.query.selectedTechs

	protected readonly searchControl = new FormControl(this.query.searchTerm(), {
		nonNullable: true,
		validators: [Validators.maxLength(80)],
	})

	protected readonly techFilters = TECHNOLOGIES

	protected readonly isFiltersExpanded = signal(false)

	protected readonly visibleTechFilters = computed(() => {
		if (this.isFiltersExpanded()) return this.techFilters

		return this.techFilters.slice(0, 9)
	})

	constructor() {
		this.searchControl.valueChanges
			.pipe(
				debounceTime(SEARCH_DEBOUNCE_MILLIS),
				distinctUntilChanged(),
				takeUntilDestroyed()
			)
			.subscribe((term) => {
				if (this.searchControl.valid) this.updateQuery({ title: term || null })
			})

		effect(() => {
			const urlTerm = this.query.searchTerm()

			if (this.searchControl.value !== urlTerm) {
				this.searchControl.setValue(urlTerm, { emitEvent: false })
			}
		})
	}

	toggleFiltersExpand() {
		this.isFiltersExpanded.update((v) => !v)
	}

	onTechClick(tech: string | null) {
		let newTechs: string[] = []

		if (tech !== null) {
			const current = this.selectedTechs()

			newTechs = current.includes(tech)
				? current.filter((value) => value !== tech)
				: [...current, tech]
		}
		this.updateQuery({ tech: newTechs.length > 0 ? newTechs.join(",") : null })
	}

	private updateQuery(queryParams: Record<string, string | null>) {
		this.router.navigate([], {
			relativeTo: this.route,
			queryParams,
			queryParamsHandling: "merge",
			replaceUrl: true,
		})
	}
}
