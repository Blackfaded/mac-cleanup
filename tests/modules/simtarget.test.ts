import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { fakeCommand } from "../helpers/fake-command.js";
import { evaluate, fixture, moduleSource } from "../helpers/fixtures.js";

test("the simulator device module lists only iOS devices and deletes the selected UDID", async (t) => {
	const home = await fixture(t);
	const devices = join(home, "Library/Developer/CoreSimulator/Devices");
	await mkdir(devices, { recursive: true });
	const output = {
		devices: {
			"com.apple.CoreSimulator.SimRuntime.iOS-18-5": [
				{ name: "iPhone 16", udid: "iphone-one", isAvailable: true },
				{ name: "iPhone 15", udid: "iphone-two", isAvailable: false },
				{ name: "Incomplete entry" },
			],
			"com.apple.CoreSimulator.SimRuntime.watchOS-11-5": [
				{ name: "Apple Watch", udid: "watch-one", isAvailable: true },
			],
		},
	};
	const fake = await fakeCommand(home, "xcrun", JSON.stringify(output));

	await evaluate(
		home,
		`${moduleSource("simtarget", "IosSimulatorModule")}
		import assert from 'node:assert/strict';
		assert.deepEqual(targets.map(target => target.id), [
			'ios-simulator-iphone-one', 'ios-simulator-iphone-two',
		]);
		const selected = targets[1];
		assert.equal(selected.name, 'iOS simulator (unavailable): iPhone 15');
		assert.deepEqual(selected.paths, [${JSON.stringify(join(devices, "iphone-two"))}]);
		await selected.clean();
		`,
		fake.env,
	);
	await fake.assertCalls([
		["simctl", "list", "devices", "--json"],
		["simctl", "delete", "iphone-two"],
	]);
});
