import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "my-personal-budget",
		compatibilityDate: "2026-12-24",
		entrypoint: "./worker/index.ts",
		assets: {
			notFoundHandling: "single-page-application",
			runWorkerFirst: [
				"/api/*",
			],
		},
		env: {
			DB: bindings.d1({
				name: "personal-budget",
				id: "d050326f-a694-4f13-a6c4-5a77de5806a4",
			}),
			ASSETS: bindings.assets(),
		},
	},
});
