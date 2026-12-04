#!/usr/bin/env node

import { createRequire } from "node:module";
import { Command } from "commander";

import { availableDiskSpace } from "./lib/disk.js";
import { formatSize } from "./lib/size.js";
import { AndroidModule } from "./modules/android.js";
import { BunModule } from "./modules/bun.js";
import { DenoModule } from "./modules/deno.js";
import { DockerModule } from "./modules/docker.js";
import { GradleModule } from "./modules/gradle.js";
import { HomebrewModule } from "./modules/homebrew.js";
import { NodeProjectsModule } from "./modules/node-projects.js";
import { NpmModule } from "./modules/npm.js";
import { NvmModule } from "./modules/nvm.js";
import { OllamaModule } from "./modules/ollama.js";
import { OpenCodeModule } from "./modules/opencode.js";
import { PlaywrightModule } from "./modules/playwright.js";
import { PnpmModule } from "./modules/pnpm.js";
import { PulumiModule } from "./modules/pulumi.js";
import { PuppeteerModule } from "./modules/puppeteer.js";
import { IosSimulatorRuntimeModule } from "./modules/simruntime.js";
import { IosSimulatorModule } from "./modules/simtarget.js";
import { VsCodeModule } from "./modules/vscode.js";
import { XcodeModule } from "./modules/xcode.js";
import { YarnModule } from "./modules/yarn.js";
import * as terminal from "./terminal.js";
import type { CleanupModule, SizedTarget, TargetGroup } from "./types.js";

const { version }: { version: string } = createRequire(import.meta.url)(
	"../package.json",
);

const program = new Command()
	.name("mac-dev-cleanup")
	.version(version)
	.description(
		"Conservative cleanup for macOS developer-tool caches and generated data.",
	);

type ModuleGroup = { label: string; modules: CleanupModule[] };

const moduleGroups: ModuleGroup[] = [
	{ label: "Node.js projects", modules: [new NodeProjectsModule(program)] },
	{
		label: "JavaScript tools",
		modules: [
			new NpmModule(program),
			new YarnModule(program),
			new PnpmModule(program),
			new NvmModule(program),
			new BunModule(program),
			new DenoModule(program),
		],
	},
	{
		label: "Build tools",
		modules: [new GradleModule(program), new XcodeModule(program)],
	},
	{
		label: "Simulators and devices",
		modules: [
			new IosSimulatorModule(program),
			new IosSimulatorRuntimeModule(program),
			new AndroidModule(program),
		],
	},
	{ label: "Containers", modules: [new DockerModule(program)] },
	{ label: "Local AI", modules: [new OllamaModule(program)] },
	{
		label: "Other tools",
		modules: [
			new PulumiModule(program),
			new PuppeteerModule(program),
			new OpenCodeModule(program),
			new HomebrewModule(program),
			new PlaywrightModule(program),
			new VsCodeModule(program),
		],
	},
];

async function collectModuleTargets(
	module: CleanupModule,
): Promise<SizedTarget[]> {
	const targets = await module.getTargets();
	return Promise.all(
		targets.map(async (target) => {
			const bytes = await target.size?.();
			return { ...target, bytes: Number.isFinite(bytes) ? bytes : undefined };
		}),
	);
}

async function collectGroup({
	label,
	modules,
}: ModuleGroup): Promise<TargetGroup> {
	const moduleTargets = await Promise.all(modules.map(collectModuleTargets));
	const targets = moduleTargets.flat();
	targets.sort(
		(a, b) => (b.bytes ?? -1) - (a.bytes ?? -1) || a.name.localeCompare(b.name),
	);
	return { label, targets };
}

async function cleanup(): Promise<void> {
	terminal.printHeader(await availableDiskSpace());

	const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY);
	const groups = await terminal.withScanSpinner(interactive, () =>
		Promise.all(moduleGroups.map(collectGroup)),
	);
	const targets = groups.flatMap((group) => group.targets);
	terminal.printScanSummary(targets.length);

	if (targets.length === 0) {
		console.log("Nothing was removed.");
		return;
	}

	const selectedIds = await terminal.selectTargetIds(groups, interactive);
	if (selectedIds === undefined) return;
	const ids = new Set(selectedIds);
	const selected = targets.filter((target) => ids.has(target.id));
	if (selected.length === 0) {
		console.log("Nothing selected. Nothing was removed.");
		return;
	}

	if (!(await terminal.confirmCleanup(selected))) {
		console.log("Cancelled. Nothing was removed.");
		return;
	}

	for (const target of selected) {
		try {
			await target.clean();
			terminal.printCleaned(target.name);
		} catch (error) {
			terminal.printError(error, target.name);
		}
	}
	console.log(
		`\nAvailable disk space after cleanup: ${formatSize(await availableDiskSpace())}`,
	);
}

try {
	program.action(cleanup);
	await program.parseAsync();
} catch (error) {
	if (error instanceof Error && error.name === "ExitPromptError") {
		console.log("\nCancelled. Nothing was removed.");
	} else {
		terminal.printError(error);
		process.exitCode = 1;
	}
}
