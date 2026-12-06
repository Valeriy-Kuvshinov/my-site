import { Injectable, inject } from "@angular/core"

import { ContactFormData } from "@/shared/interfaces/form"

import { HttpService } from "../http.service"

const MAIL_ENDPOINT = "mail"

@Injectable({
	providedIn: "root",
})
export class MailService {
	private readonly http = inject(HttpService)

	async sendContactMail(formData: ContactFormData): Promise<void> {
		await this.http.post<void>(`${MAIL_ENDPOINT}/contact`, formData)
	}
}
