import assert from "node:assert/strict";
import { readFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { fakeCommand } from "./fake-command.js";
import { evaluate, fixture, moduleSource, seed } from "./fixtures.js";

export function testDirectoryCleanup(options: {
	module: string;
	className: string;
	targets: Record<string, string>;
	preserved: string[];
}) {
	const source = moduleSource(options.module, options.className);
	const targetsWithPaths = `${source}
		console.log(JSON.stringify(targets.map(({ id, paths }) => [id, ...paths]).sort()));
	`;

	test(`${options.module} discovers and cleans only the selected directories`, async (t) => {
		const home = await fixture(t);
		assert.equal(await evaluate(home, targetsWithPaths), "[]");

		const targets = Object.entries(options.targets);
		const files = await Promise.all(
			targets.map(([, directory]) => seed(home, directory)),
		);
		const protectedFiles = await Promise.all(
			options.preserved.map((directory) => seed(home, directory)),
		);
		assert.deepEqual(
			JSON.parse(await evaluate(home, targetsWithPaths)),
			targets.map(([id, directory]) => [id, join(home, directory)]).sort(),
		);
		for (const file of files) {
			assert.equal(await readFile(file, "utf8"), "fixture");
		}

		for (const [index, [id]] of targets.entries()) {
			await evaluate(
				home,
				`${source}
				import assert from 'node:assert/strict';
				const target = targets.find(target => target.id === ${JSON.stringify(id)});
				assert.ok(await target.size() > 0);
				await target.clean();
				`,
			);
			for (const removed of files.slice(0, index + 1)) {
				await assert.rejects(readFile(removed), { code: "ENOENT" });
			}
			for (const kept of [...files.slice(index + 1), ...protectedFiles]) {
				assert.equal(await readFile(kept, "utf8"), "fixture");
			}
		}
	});
}

export function testCommandCleanup(options: {
	module: string;
	className: string;
	directory: string;
	target: string;
	args: string[];
}) {
	const source = moduleSource(options.module, options.className);
	const listTargets = `${source}
		console.log(JSON.stringify(targets.map(({ id, paths }) => [id, ...paths])));
	`;

	test(`${options.module} discovers its cache without calling the tool and delegates cleanup`, async (t) => {
		const home = await fixture(t);
		const fake = await fakeCommand(home, options.module);
		assert.equal(await evaluate(home, listTargets, fake.env), "[]");

		const file = await seed(home, options.directory);
		assert.deepEqual(JSON.parse(await evaluate(home, listTargets, fake.env)), [
			[options.target, join(home, options.directory)],
		]);
		await fake.assertCalls([]);
		assert.equal(await readFile(file, "utf8"), "fixture");

		await evaluate(home, `${source} await targets[0].clean();`, fake.env);
		await fake.assertCalls([options.args]);
		assert.equal(await readFile(file, "utf8"), "fixture");

		await unlink(fake.command);
		assert.equal(await evaluate(home, listTargets, fake.env), "[]");
	});
}
