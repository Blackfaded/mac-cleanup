import { testDirectoryCleanup } from "../helpers/cleanup-cases.js";

const code = "Library/Application Support/Code";

testDirectoryCleanup({
	module: "vscode",
	className: "VsCodeModule",
	targets: {
		"vscode-cache": `${code}/Cache`,
		"vscode-cacheddata": `${code}/CachedData`,
		"vscode-cachedextensionvsixs": `${code}/CachedExtensionVSIXs`,
	},
	preserved: [
		`${code}/User`,
		"Library/Application Support/Code - Insiders/Cache",
	],
});
