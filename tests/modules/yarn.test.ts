import { testCommandCleanup } from "../helpers/cleanup-cases.js";

testCommandCleanup({
	module: "yarn",
	className: "YarnModule",
	directory: "Library/Caches/Yarn",
	target: "yarn-cache",
	args: ["cache", "clean"],
});
