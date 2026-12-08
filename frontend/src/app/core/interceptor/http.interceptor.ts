import { HttpInterceptorFn, HttpErrorResponse } from "@angular/common/http"
import { timeout, catchError, throwError } from "rxjs"

interface HttpHeaders {
	"Cache-Control": string
	Pragma: string
	Expires: string
	[key: string]: string
}

const HTTP_ABORT_TIMEOUT_MILLIS = 1000 * 60 * 3

const BASE_HEADERS: HttpHeaders = {
	Accept: "application/json",
	"Cache-Control": "no-cache, no-store, must-revalidate",
	Pragma: "no-cache",
	Expires: "0",
}

function getErrorMessage(error: HttpErrorResponse): string {
	const body: unknown = error.error

	if (body && typeof body === "object" && "message" in body) {
		const { message } = body

		if (Array.isArray(message)) return message.join(", ")

		if (typeof message === "string") return message
	}
	if (error.status === 413) return "File is too large"

	if (error.status === 0) return $localize`:@@errors.unreachable:Server is unreachable`

	return `HTTP ${error.status}: ${error.message}`
}

export const httpInterceptor: HttpInterceptorFn = (req, next) => {
	const modifiedReq = req.clone({
		withCredentials: true,
		setHeaders: BASE_HEADERS,
	})

	return next(modifiedReq).pipe(
		timeout(HTTP_ABORT_TIMEOUT_MILLIS),
		catchError((error: unknown) => {
			console.error("HTTP Pipeline Error: ", error)

			if (error instanceof HttpErrorResponse) {
				return throwError(() => new Error(getErrorMessage(error)))
			}
			if (error instanceof Error) return throwError(() => error)

			return throwError(
				() => new Error(typeof error === "string" ? error : "An unknown error occurred")
			)
		})
	)
}
