import { testCommandCleanup } from "../helpers/cleanup-cases.js";

testCommandCleanup({
	module: "npm",
	className: "NpmModule",
	directory: ".npm",
	target: "npm-cache",
	args: ["cache", "clean", "--force"],
});
