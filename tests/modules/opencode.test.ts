import { testDirectoryCleanup } from "../helpers/cleanup-cases.js";

testDirectoryCleanup({
	module: "opencode",
	className: "OpenCodeModule",
	targets: { "opencode-cache": ".cache/opencode" },
	preserved: [".config/opencode", ".local/share/opencode"],
});
