import { testDirectoryCleanup } from "../helpers/cleanup-cases.js";

testDirectoryCleanup({
	module: "pulumi",
	className: "PulumiModule",
	targets: { "pulumi-plugins": ".pulumi/plugins" },
	preserved: [".pulumi/workspaces", ".pulumi/stacks"],
});
