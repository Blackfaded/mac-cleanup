import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { testDirectoryCleanup } from "../helpers/cleanup-cases.js";
import { evaluate, fixture, moduleSource, seed } from "../helpers/fixtures.js";

testDirectoryCleanup({
	module: "bun",
	className: "BunModule",
	targets: { "bun-cache": ".bun/install/cache" },
	preserved: [".bun/install/global"],
});

test("Bun skips a shared links store and rechecks it before deletion", async (t) => {
	const home = await fixture(t);
	await seed(home, ".bun/install/cache");
	const source = moduleSource("bun", "BunModule");
	await evaluate(
		home,
		`${source}
		import assert from 'node:assert/strict';
		import { mkdir } from 'node:fs/promises';
		await mkdir(process.env.HOME + '/.bun/install/cache/links');
		await assert.rejects(targets[0].clean(), /global links store/);
		`,
	);
	const linkStore = await seed(home, ".bun/install/cache/links");
	await evaluate(
		home,
		`${source}
		import assert from 'node:assert/strict';
		assert.deepEqual(targets, []);
		`,
	);
	assert.equal(await readFile(linkStore, "utf8"), "fixture");
});
