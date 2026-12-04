import { join } from "node:path";
import type { Command } from "commander";

import { exists, home, removeAllowedDirectory } from "../lib/filesystem.js";
import { directorySize } from "../lib/size.js";
import type { CleanupModule, CleanupTarget } from "../types.js";

const path = join(home, "Library", "Caches", "ms-playwright");

export class PlaywrightModule implements CleanupModule {
	readonly id = "playwright";

	constructor(protected readonly program: Command) {}

	async getTargets(): Promise<CleanupTarget[]> {
		if (!(await exists(path))) return [];

		return [
			{
				id: "playwright-browsers",
				name: "Playwright browser downloads",
				paths: [path],
				description:
					"Shared browser binaries in Playwright's default macOS cache. MCP browser profiles are excluded.",
				consequence:
					"Close Playwright browsers first. Tests cannot launch these browsers until you run your project's playwright install command again.",
				size: () => directorySize(path),
				clean: () => removeAllowedDirectory(path),
			},
		];
	}
}
