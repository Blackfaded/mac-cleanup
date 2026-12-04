import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { fakeCommand } from "../helpers/fake-command.js";
import { evaluate, fixture, moduleSource } from "../helpers/fixtures.js";

const source = moduleSource("ollama", "OllamaModule");
const models = [
	"NAME          ID              SIZE      MODIFIED",
	"llama3.2:3b   123456789abc    2.0 GB    1 day ago",
	"qwen2.5:7b    abc123456789    4.7 GB    2 days ago",
	"",
].join("\n");

test("Ollama lists installed models and removes only the selected model", async (t) => {
	const home = await fixture(t);
	await mkdir(join(home, ".ollama/models"), { recursive: true });
	const fake = await fakeCommand(home, "ollama", models);

	await evaluate(
		home,
		`${source}
		import assert from 'node:assert/strict';
		assert.deepEqual(targets.map(target => target.id), ['ollama-llama3.2:3b', 'ollama-qwen2.5:7b']);
		await targets.find(target => target.id === 'ollama-qwen2.5:7b').clean();
		`,
		fake.env,
	);
	await fake.assertCalls([["list"], ["rm", "qwen2.5:7b"]]);
});
