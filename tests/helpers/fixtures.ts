import { execFile } from "node:child_process";
import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const exec = promisify(execFile);
const root = fileURLToPath(new URL("../../", import.meta.url));

export async function fixture(t: TestContext) {
	const home = await mkdtemp(join(tmpdir(), "mac-dev-cleanup-test-"));
	t.after(() => rm(home, { recursive: true, force: true }));
	return realpath(home);
}

export async function seed(home: string, directory: string) {
	const path = join(home, directory);
	await mkdir(path, { recursive: true });
	const file = join(path, "keep.txt");
	await writeFile(file, "fixture");
	return file;
}

export async function runNode(
	home: string,
	args: string[],
	env: NodeJS.ProcessEnv = {},
) {
	const { stdout } = await exec(
		process.execPath,
		["--import", "tsx", ...args],
		{
			cwd: root,
			env: { ...process.env, HOME: home, PATH: "/usr/bin:/bin", ...env },
			timeout: 10000,
		},
	);
	return stdout.trim();
}

export function evaluate(
	home: string,
	source: string,
	env: NodeJS.ProcessEnv = {},
) {
	return runNode(home, ["--input-type=module", "--eval", source], env);
}

export function moduleSource(file: string, name: string) {
	return `
		import { Command } from 'commander';
		import { ${name} } from './src/modules/${file}.ts';
		const targets = await new ${name}(new Command()).getTargets();
	`;
}
