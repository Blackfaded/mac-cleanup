import { testCommandCleanup } from "../helpers/cleanup-cases.js";

testCommandCleanup({
	module: "pnpm",
	className: "PnpmModule",
	directory: "Library/pnpm",
	target: "pnpm-store",
	args: ["store", "prune"],
});
