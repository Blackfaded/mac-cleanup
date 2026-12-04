import { testDirectoryCleanup } from "../helpers/cleanup-cases.js";

testDirectoryCleanup({
	module: "playwright",
	className: "PlaywrightModule",
	targets: { "playwright-browsers": "Library/Caches/ms-playwright" },
	preserved: ["Library/Caches/ms-playwright-mcp"],
});
