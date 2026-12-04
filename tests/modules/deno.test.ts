import { testDirectoryCleanup } from "../helpers/cleanup-cases.js";

testDirectoryCleanup({
	module: "deno",
	className: "DenoModule",
	targets: { "deno-cache": "Library/Caches/deno" },
	preserved: [".deno/bin"],
});
