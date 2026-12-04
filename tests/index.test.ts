import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { fixture, runNode, seed } from "./helpers/fixtures.js";

test("the non-interactive CLI lists candidates without removing them", async (t) => {
	const home = await fixture(t);
	const cacheFile = await seed(home, "Library/Caches/deno");
	const stdout = await runNode(home, ["src/index.ts"], {
		PATH: home,
		NO_COLOR: "1",
	});

	assert.match(stdout, /1 cleanup candidate found/);
	assert.match(stdout, /Deno cache/);
	assert.match(stdout, /Run in an interactive terminal.*Nothing was removed/);
	assert.equal(await readFile(cacheFile, "utf8"), "fixture");
});
