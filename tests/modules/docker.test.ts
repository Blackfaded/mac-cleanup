import assert from "node:assert/strict";
import { mkdir, rmdir, unlink } from "node:fs/promises";
import { join } from "node:path";
import { type TestContext, test } from "node:test";
import { fakeCommand } from "../helpers/fake-command.js";
import { evaluate, fixture, moduleSource } from "../helpers/fixtures.js";

const source = moduleSource("docker", "DockerModule");
const actions = [
	["docker-build-cache", ["builder", "prune", "--force"]],
	["docker-dangling-images", ["image", "prune", "--force"]],
	["docker-unused-images", ["image", "prune", "--all", "--force"]],
] as const;

async function dockerFixture(t: TestContext) {
	const home = await fixture(t);
	const data = join(home, "Library", "Containers", "com.docker.docker");
	await mkdir(data, { recursive: true });

	const fake = await fakeCommand(home, "docker");
	return { home, data, ...fake };
}

const listTargetIds = `${source} console.log(JSON.stringify(targets.map(target => target.id).sort()));`;

test("Docker finds no targets without its data directory", async (t) => {
	const { home, data, env, assertCalls } = await dockerFixture(t);
	await rmdir(data);

	assert.equal(await evaluate(home, listTargetIds, env), "[]");
	await assertCalls([]);
});

test("Docker finds no targets without the Docker command", async (t) => {
	const { home, command, env } = await dockerFixture(t);
	await unlink(command);

	assert.equal(await evaluate(home, listTargetIds, env), "[]");
});

test("Docker discovers all three targets without calling Docker", async (t) => {
	const { home, env, assertCalls } = await dockerFixture(t);

	const output = await evaluate(home, listTargetIds, env);
	const expectedIds = actions.map(([id]) => id).sort();
	assert.deepEqual(JSON.parse(output), expectedIds);
	await assertCalls([]);
});

for (const [id, args] of actions) {
	test(`${id} runs exactly one Docker command with the expected arguments`, async (t) => {
		const { home, env, assertCalls } = await dockerFixture(t);

		await evaluate(
			home,
			`${source}
			const target = targets.find(target => target.id === ${JSON.stringify(id)});
			await target.clean();
			`,
			env,
		);

		await assertCalls([args]);
	});
}
