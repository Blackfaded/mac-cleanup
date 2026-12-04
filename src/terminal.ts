import { styleText } from "node:util";
import { checkbox, confirm, Separator } from "@inquirer/prompts";
import ora from "ora";
import stringWidth from "string-width";

import { formatSize } from "./lib/size.js";
import type { SizedTarget, TargetGroup } from "./types.js";

export function printHeader(freeSpace: number | undefined): void {
	const diskStatus =
		freeSpace === undefined
			? "Free space unavailable"
			: `${formatSize(freeSpace)} free`;
	console.log(`\n${styleText("bold", "mac-dev-cleanup")} · ${diskStatus}\n`);
}

export async function withScanSpinner<T>(
	interactive: boolean,
	scan: () => Promise<T>,
): Promise<T> {
	const spinner = ora({
		text: "Scanning for cleanup candidates and estimating sizes…",
		stream: process.stdout,
		isEnabled: interactive && process.env.TERM !== "dumb",
		color: process.stdout.hasColors?.() ? "cyan" : false,
	}).start();

	try {
		return await scan();
	} finally {
		spinner.stop();
	}
}

export function printScanSummary(count: number): void {
	console.log(
		`${styleText("green", "✓")} ${count} cleanup ${count === 1 ? "candidate" : "candidates"} found.`,
	);
}

function buildChoices(groups: TargetGroup[]) {
	const targets = groups.flatMap((group) => group.targets);
	const sizeWidth = targets.reduce(
		(width, target) => Math.max(width, formatSize(target.bytes).length),
		0,
	);
	const nameWidth = Math.min(
		targets.reduce(
			(width, target) => Math.max(width, stringWidth(target.name)),
			0,
		),
		Math.max(0, (process.stdout.columns ?? 80) - sizeWidth - 8),
	);
	return groups
		.filter((group) => group.targets.length > 0)
		.flatMap(({ label, targets }) => [
			new Separator(" "),
			new Separator(styleText(["bold", "cyan"], label)),
			...targets.map((target) => {
				const size = formatSize(target.bytes);
				const gap = " ".repeat(
					Math.max(2, nameWidth - stringWidth(target.name) + 2),
				);
				return {
					name: `${target.name}${gap}${styleText("dim", size.padStart(sizeWidth))}`,
					value: target.id,
					description: `${target.description} ${target.consequence}`,
				};
			}),
		]);
}

export async function selectTargetIds(
	groups: TargetGroup[],
	interactive: boolean,
): Promise<string[] | undefined> {
	const choices = buildChoices(groups);
	if (!interactive) {
		for (const choice of choices) {
			console.log(
				`  ${choice instanceof Separator ? choice.separator : choice.name}`.trimEnd(),
			);
		}
		console.log(
			"\nRun in an interactive terminal to select targets. Nothing was removed.",
		);
		return undefined;
	}

	return checkbox({
		message: "Select cleanup targets:",
		choices,
		pageSize: Math.min(14, Math.max(3, (process.stdout.rows ?? 24) - 8)),
		loop: false,
		theme: {
			icon: { cursor: "❯", checked: "◉", unchecked: "◯" },
			style: {
				keysHelpTip: () =>
					styleText(
						"dim",
						"↑↓ Navigate · Space Select · Enter Review · A All · I Invert",
					),
				renderSelectedChoices: (items: readonly unknown[]) =>
					`${items.length} selected`,
			},
		},
	});
}

export function confirmCleanup(selected: SizedTarget[]): Promise<boolean> {
	console.log(`\n${styleText("bold", "Selected targets:")}`);
	for (const target of selected) {
		console.log(`  ${target.name} · ${formatSize(target.bytes)}`);
		console.log(`    ${styleText("dim", target.consequence)}`);
	}
	const estimatedBytes = selected.reduce(
		(total, target) => total + (target.bytes ?? 0),
		0,
	);
	const unknownSizes = selected.filter(
		(target) => target.bytes === undefined,
	).length;
	const estimate =
		unknownSizes === selected.length ? undefined : estimatedBytes;
	const sizeNote = unknownSizes
		? ` · ${unknownSizes} without a size estimate`
		: "";
	console.log(
		`\n${styleText("bold", "Estimated space:")} ${formatSize(estimate)}${sizeNote}`,
	);

	return confirm({
		message: styleText("yellow", "Permanently remove the selected items?"),
		default: false,
	});
}

export function printCleaned(name: string): void {
	console.log(`${styleText("green", "✓ Cleaned:")} ${name}`);
}

export function printError(error: unknown, targetName?: string): void {
	const label = targetName === undefined ? "Error:" : "✗ Failed:";
	const target = targetName === undefined ? "" : `${targetName}: `;
	const message = error instanceof Error ? error.message : String(error);
	console.error(
		`${styleText("red", label, { stream: process.stderr })} ${target}${message}`,
	);
}
