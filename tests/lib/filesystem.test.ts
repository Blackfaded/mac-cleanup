import assert from "node:assert/strict";
import { readFile, symlink } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { evaluate, fixture, seed } from "../helpers/fixtures.js";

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

test("project directory validation rejects a symlink that leads outside the home", async (t) => {
	const home = await fixture(t);
	const outside = await fixture(t);
	await seed(home, "project");
	await symlink(outside, join(home, "linked-project"));

	await evaluate(
		home,
		`
		import assert from 'node:assert/strict';
		import { join } from 'node:path';
		import { projectDirectory } from './src/lib/filesystem.ts';
		const project = join(process.env.HOME, 'project');
		assert.equal(await projectDirectory(project), project);
		await assert.rejects(
			projectDirectory(join(process.env.HOME, 'linked-project')),
			/must be below the current user's home directory/,
		);
		`,
	);
});
