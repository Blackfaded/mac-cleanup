import assert from "node:assert/strict";
import { mkdir, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { findNodeProjectRoots } from "../../src/lib/projects.js";
import { fixture } from "../helpers/fixtures.js";

async function createProject(root: string, directory: string) {
	const project = join(root, directory);
	await mkdir(project, { recursive: true });
	await writeFile(join(project, "package.json"), "{}");
	return project;
}

test("project discovery includes the depth limit and skips deeper projects", async (t) => {
	const root = await fixture(t);
	const atLimit = await createProject(root, "first/project");
	const deeper = await createProject(root, "second/nested/project");

	assert.deepEqual(await findNodeProjectRoots([root], 2), [atLimit]);
	assert.deepEqual(await findNodeProjectRoots([root], 3), [atLimit, deeper]);
});

test("project discovery skips symlinks, Git metadata and installed dependencies", async (t) => {
	const root = await fixture(t);
	const outside = await fixture(t);
	const linkedProject = await createProject(outside, "linked-project");
	const visible = await createProject(root, "visible");
	await createProject(root, ".git/hidden");
	await createProject(root, "node_modules/dependency");
	await symlink(linkedProject, join(root, "linked"));

	assert.deepEqual(await findNodeProjectRoots([root], 5), [visible]);
});

test("overlapping scan roots produce one target for the outermost project", async (t) => {
	const root = await fixture(t);
	const outer = await createProject(root, "project");
	const nested = await createProject(outer, "packages/app");

	assert.deepEqual(await findNodeProjectRoots([nested, root, outer], 5), [
		outer,
	]);
});
