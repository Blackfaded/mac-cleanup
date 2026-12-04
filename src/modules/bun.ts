import { join } from "node:path";
import type { Command } from "commander";

import { exists, home, removeAllowedDirectory } from "../lib/filesystem.js";
import { directorySize } from "../lib/size.js";
import type { CleanupModule, CleanupTarget } from "../types.js";

const path = join(home, ".bun", "install", "cache");
const links = join(path, "links");

export class BunModule implements CleanupModule {
	readonly id = "bun";

	constructor(protected readonly program: Command) {}

	async getTargets(): Promise<CleanupTarget[]> {
		// Projects can symlink into Bun's global store; never remove that store.
		if (!(await exists(path)) || (await exists(links))) return [];

		return [
			{
				id: "bun-cache",
				name: "Bun package cache",
				paths: [path],
				description:
					"Downloaded packages in Bun's default cache, without a global links store.",
				consequence:
					"Future installs may download packages again. Global installations remain.",
				size: () => directorySize(path),
				clean: async () => {
					if (await exists(links)) {
						throw new Error("Refusing to remove Bun's global links store.");
					}
					await removeAllowedDirectory(path);
				},
			},
		];
	}
}
