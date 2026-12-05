interface FileError {
	title: string
	message: string
}

export interface FileRules {
	maxSizeMB: number
	allowedTypes: readonly string[]
	formatErrorMessage: string
}

export function validateFile(file: File, rules: FileRules): FileError | null {
	const { maxSizeMB, allowedTypes, formatErrorMessage } = rules

	if (file.size > maxSizeMB * 1024 * 1024) {
		return { title: "File Too Big!", message: `File size exceeds ${maxSizeMB} MB!` }
	}
	if (!allowedTypes.includes(file.type)) {
		return { title: "Invalid Format!", message: formatErrorMessage }
	}
	return null
}
