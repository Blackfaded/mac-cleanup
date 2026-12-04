import { join } from "node:path";
import type { Command } from "commander";

import { exists, home, removeAllowedDirectory } from "../lib/filesystem.js";
import { directorySize } from "../lib/size.js";
import type { CleanupModule, CleanupTarget } from "../types.js";

export class VsCodeModule implements CleanupModule {
	readonly id = "vscode";

	constructor(protected readonly program: Command) {}

	async getTargets(): Promise<CleanupTarget[]> {
		const targets: CleanupTarget[] = [];
		for (const [directory, label] of [
			["Cache", "browser cache"],
			["CachedData", "compiled code cache"],
			["CachedExtensionVSIXs", "extension download cache"],
		] as const) {
			const path = join(
				home,
				"Library",
				"Application Support",
				"Code",
				directory,
			);
			if (!(await exists(path))) continue;
			targets.push({
				id: `vscode-${directory.toLowerCase()}`,
				name: `VS Code ${label}`,
				paths: [path],
				description: `Regenerable VS Code data in ${directory}.`,
				consequence:
					"Quit VS Code first. Cache data will be rebuilt or downloaded; settings, installed extensions, and workspace state remain.",
				size: () => directorySize(path),
				clean: () => removeAllowedDirectory(path),
			});
		}
		return targets;
	}
}
