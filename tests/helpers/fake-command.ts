import assert from "node:assert/strict";
import { chmod, mkdir, readFile, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";

export async function fakeCommand(home: string, name: string, stdout = "") {
	const bin = join(home, "bin");
	await mkdir(bin);
	// Only the fake command and the lookup utility are visible to the module.
	await symlink("/usr/bin/which", join(bin, "which"));
	const command = join(bin, name);
	await writeFile(
		command,
		`#!/bin/sh
printf '%s\\0' "$#" "$@" >> "$COMMAND_LOG"
printf '%s' "$COMMAND_STDOUT"
`,
	);
	await chmod(command, 0o755);

	const log = join(home, "commands.log");
	return {
		command,
		env: { PATH: bin, COMMAND_LOG: log, COMMAND_STDOUT: stdout },
		async assertCalls(expected: readonly (readonly string[])[]) {
			if (expected.length === 0) {
				await assert.rejects(readFile(log), { code: "ENOENT" });
				return;
			}
			const args = expected.flatMap((call) => [String(call.length), ...call]);
			assert.deepEqual(await readFile(log, "utf8"), `${args.join("\0")}\0`);
		},
	};
}
