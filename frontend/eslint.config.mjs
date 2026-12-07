import js from "@eslint/js"
import { defineConfig } from "eslint/config"
import tseslint from "typescript-eslint"
import angular from "angular-eslint"

export default defineConfig([
	{
		files: ["**/*.ts"],
		extends: [
			js.configs.recommended,
			tseslint.configs.recommended,
			tseslint.configs.stylistic,
			angular.configs.tsRecommended,
		],
		processor: angular.createProcessor(),
		rules: {
			"@angular-eslint/directive-selector": [
				"error",
				{
					type: "attribute",
					prefix: "app",
					style: "camelCase",
				},
			],
			"@angular-eslint/component-selector": [
				"error",
				{
					type: ["element", "attribute"],
					prefix: "app",
					style: "kebab-case",
				},
			],
			"@typescript-eslint/no-unused-vars": ["error", { ignoreRestSiblings: true }],
		},
	},
	{
		files: ["**/*.html"],
		extends: [angular.configs.templateRecommended],
	},
	{
		files: ["**/*.html"],
		ignores: ["src/app/pages/admin/**", "src/app/pages/login/**"],
		extends: [angular.configs.templateAccessibility],
		rules: {
			"@angular-eslint/template/elements-content": [
				"error",
				{ allowList: ["app-toggle-option"] },
			],
		},
	},
	{
		files: ["**/*.html"],
		ignores: ["src/index.html"],
		extends: [angular.configs.templateRecommended],
		rules: { "@angular-eslint/template/prefer-self-closing-tags": "error" },
	},
])
