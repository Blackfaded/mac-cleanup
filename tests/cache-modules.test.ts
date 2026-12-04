import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import {
	chmod,
	mkdir,
	mkdtemp,
	readFile,
	rm,
	symlink,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const exec = promisify(execFile);
const root = fileURLToPath(new URL("../", import.meta.url));
const modules = [
	["bun", "BunModule", [".bun/install/cache"], ".bun/install/global"],
	["deno", "DenoModule", ["Library/Caches/deno"], ".deno/bin"],
	[
		"homebrew",
		"HomebrewModule",
		["Library/Caches/Homebrew"],
		"Library/Homebrew/installed",
	],
	[
		"playwright",
		"PlaywrightModule",
		["Library/Caches/ms-playwright"],
		"Library/Caches/ms-playwright-mcp",
	],
	[
		"vscode",
		"VsCodeModule",
		[
			"Library/Application Support/Code/Cache",
			"Library/Application Support/Code/CachedData",
			"Library/Application Support/Code/CachedExtensionVSIXs",
		],
		"Library/Application Support/Code/User",
	],
] as const;

async function fixture(t: { after: (fn: () => Promise<void>) => void }) {
	const home = await mkdtemp(join(tmpdir(), "mac-cleanup-test-"));
	t.after(() => rm(home, { recursive: true, force: true }));
	return home;
}

async function seed(home: string, directory: string) {
	const path = join(home, directory, "keep.txt");
	await mkdir(dirname(path), { recursive: true });
	await writeFile(path, "fixture");
	return path;
}

async function evaluate(
	home: string,
	source: string,
	env: NodeJS.ProcessEnv = {},
) {
	const { stdout } = await exec(
		process.execPath,
		["--import", "tsx", "--input-type=module", "--eval", source],
		{
			cwd: root,
			env: { ...process.env, HOME: home, ...env },
		},
	);
	return stdout.trim();
}

function moduleSource(file: string, name: string) {
	return `
		import { Command } from 'commander';
		import { ${name} } from './src/modules/${file}.ts';
		const targets = await new ${name}(new Command()).getTargets();
	`;
}

for (const [file, name, directories, protectedDirectory] of modules) {
	test(`${file}: discovery is read-only and cleanup preserves non-cache data`, async (t) => {
		const home = await fixture(t);
		const source = moduleSource(file, name);
		assert.equal(
			await evaluate(home, `${source} console.log(targets.length);`),
			"0",
		);
		for (const directory of directories) await seed(home, directory);
		const protectedFile = await seed(home, protectedDirectory);
		const ids = JSON.parse(
			await evaluate(
				home,
				`${source}
			console.log(JSON.stringify(targets.map(t => t.id)));
		`,
			),
		) as string[];
		assert.equal(ids.length, directories.length);
		assert.equal(new Set(ids).size, ids.length);
		for (const directory of directories) {
			assert.equal(
				await readFile(join(home, directory, "keep.txt"), "utf8"),
				"fixture",
			);
		}
		await evaluate(
			home,
			`${source}
			for (const target of targets) {
				if (!(await target.size() > 0)) throw new Error('Missing size');
				await target.clean();
			}
		`,
		);
		for (const directory of directories) {
			await assert.rejects(readFile(join(home, directory, "keep.txt")), {
				code: "ENOENT",
			});
		}
		assert.equal(await readFile(protectedFile, "utf8"), "fixture");
	});
}

test("Bun skips a shared links store and rechecks it before deletion", async (t) => {
	const home = await fixture(t);
	await seed(home, ".bun/install/cache");
	await evaluate(
		home,
		`${moduleSource("bun", "BunModule")}
		import assert from 'node:assert/strict';
		import { mkdir } from 'node:fs/promises';
		await mkdir(process.env.HOME + '/.bun/install/cache/links');
		await assert.rejects(targets[0].clean(), /global links store/);
	`,
	);
	assert.equal(
		await evaluate(
			home,
			`${moduleSource("bun", "BunModule")} console.log(targets.length);`,
		),
		"0",
	);
});

test("direct cleanup rejects symlinked targets and parent directories", async (t) => {
	const home = await fixture(t);
	const outside = await fixture(t);
	const protectedFile = await seed(outside, "cache");
	await symlink(join(outside, "cache"), join(home, "cache"));
	await symlink(outside, join(home, "parent"));
	await evaluate(
		home,
		`
		import assert from 'node:assert/strict';
		import { removeAllowedDirectory } from './src/lib/filesystem.ts';
		for (const path of ['cache', 'parent/cache']) {
			await assert.rejects(removeAllowedDirectory(process.env.HOME + '/' + path), /symbolic link/);
		}
		await assert.rejects(removeAllowedDirectory(process.env.HOME), /outside the home/);
		await assert.rejects(removeAllowedDirectory(${JSON.stringify(outside)}), /outside the home/);
	`,
	);
	assert.equal(await readFile(protectedFile, "utf8"), "fixture");
});

test("VS Code only deletes the selected cache", async (t) => {
	const home = await fixture(t);
	const base = "Library/Application Support/Code";
	await seed(home, `${base}/Cache`);
	const keep = await seed(home, `${base}/CachedData`);
	await evaluate(
		home,
		`${moduleSource("vscode", "VsCodeModule")}
		await targets.find(t => t.id === 'vscode-cache').clean();
	`,
	);
	assert.equal(await readFile(keep, "utf8"), "fixture");
});

test("Docker discovery runs no prune; cleanup uses only the selected native action", async (t) => {
	const home = await fixture(t);
	await mkdir(join(home, "Library/Containers/com.docker.docker"), {
		recursive: true,
	});
	const bin = join(home, "bin");
	await mkdir(bin);
	const log = join(home, "commands.log");
	const docker = join(bin, "docker");
	await writeFile(docker, '#!/bin/sh\nprintf "%s\\n" "$*" >> "$COMMAND_LOG"\n');
	await chmod(docker, 0o755);
	const env = { PATH: `${bin}:/usr/bin:/bin`, COMMAND_LOG: log };
	const source = moduleSource("docker", "DockerModule");
	assert.equal(
		await evaluate(home, `${source} console.log(targets.length);`, env),
		"3",
	);
	await assert.rejects(readFile(log), { code: "ENOENT" });
	await evaluate(
		home,
		`${source}
		await targets.find(t => t.id === 'docker-unused-images').clean();
	`,
		env,
	);
	assert.equal(await readFile(log, "utf8"), "image prune --all --force\n");
});
