import { testDirectoryCleanup } from "../helpers/cleanup-cases.js";

testDirectoryCleanup({
	module: "homebrew",
	className: "HomebrewModule",
	targets: { "homebrew-cache": "Library/Caches/Homebrew" },
	preserved: ["Library/Homebrew/installed"],
});
