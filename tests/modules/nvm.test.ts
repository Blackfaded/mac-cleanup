import { testDirectoryCleanup } from "../helpers/cleanup-cases.js";

testDirectoryCleanup({
	module: "nvm",
	className: "NvmModule",
	targets: { "nvm-cache": ".nvm/cache" },
	preserved: [".nvm/versions/node"],
});
