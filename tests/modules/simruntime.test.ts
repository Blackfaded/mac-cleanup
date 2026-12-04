import { join } from "node:path";
import { test } from "node:test";
import { fakeCommand } from "../helpers/fake-command.js";
import { evaluate, fixture, moduleSource } from "../helpers/fixtures.js";

test("the simulator runtime module lists installed images and deletes only the selected image", async (t) => {
	const home = await fixture(t);
	const mountPath = join(home, "SimRuntime 18.5");
	const runtimes = {
		"image-one": {
			identifier: "com.apple.CoreSimulator.SimRuntime.iOS-18-5",
			version: "18.5",
			build: "22F76",
			mountPath,
			sizeBytes: 123456,
		},
		"image-two": {
			identifier: "com.apple.CoreSimulator.SimRuntime.iOS-18-4",
			version: "18.4",
			mountPath: join(home, "SimRuntime 18.4"),
		},
		incomplete: { version: "18.3" },
	};
	const fake = await fakeCommand(home, "xcrun", JSON.stringify(runtimes));

	await evaluate(
		home,
		`${moduleSource("simruntime", "IosSimulatorRuntimeModule")}
		import assert from 'node:assert/strict';
		assert.deepEqual(targets.map(target => target.id), [
			'ios-simulator-runtime-image-one', 'ios-simulator-runtime-image-two',
		]);
		const selected = targets[0];
		assert.equal(selected.name, 'iOS simulator runtime: iOS 18.5 (22F76)');
		assert.deepEqual(selected.paths, [${JSON.stringify(mountPath)}]);
		assert.equal(await selected.size(), 123456);
		await selected.clean();
		`,
		fake.env,
	);
	await fake.assertCalls([
		["simctl", "runtime", "list", "--json"],
		["simctl", "runtime", "delete", "image-one"],
	]);
});
