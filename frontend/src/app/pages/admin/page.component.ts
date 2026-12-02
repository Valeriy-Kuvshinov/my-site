import { Meta } from "@angular/platform-browser"
import { Component, inject } from "@angular/core"

import { SystemStore } from "@/core/stores/system.store"

@Component({
	selector: "main[app-admin-page]",
	standalone: true,
	imports: [],
	templateUrl: "./page.html",
	styleUrl: "./page.css",
	host: {
		id: "main-content",
		class: "w-h-full block",
	},
})
export default class PageComponent {
	private readonly meta = inject(Meta)
	protected readonly store = inject(SystemStore)

	constructor() {
		this.meta.updateTag({ name: "robots", content: "noindex" })
	}
}
