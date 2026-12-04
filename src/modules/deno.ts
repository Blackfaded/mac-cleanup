import { join } from "node:path";
import type { Command } from "commander";

import { exists, home, removeAllowedDirectory } from "../lib/filesystem.js";
import { directorySize } from "../lib/size.js";
import type { CleanupModule, CleanupTarget } from "../types.js";

const path = join(home, "Library", "Caches", "deno");

export class DenoModule implements CleanupModule {
	readonly id = "deno";

	constructor(protected readonly program: Command) {}

	async getTargets(): Promise<CleanupTarget[]> {
		if (!(await exists(path))) return [];

		return [
			{
				id: "deno-cache",
				name: "Deno cache",
				paths: [path],
				description:
					"Downloaded modules, npm packages, and compiled data in Deno's default macOS cache.",
				consequence:
					"Close Deno tasks first. Run deno install again where needed; offline runs may fail until dependencies are restored.",
				size: () => directorySize(path),
				clean: () => removeAllowedDirectory(path),
			},
		];
	}
}
