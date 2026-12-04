import { testDirectoryCleanup } from "../helpers/cleanup-cases.js";

testDirectoryCleanup({
	module: "gradle",
	className: "GradleModule",
	targets: { "gradle-cache": ".gradle/caches" },
	preserved: [".gradle/init.d", ".gradle/wrapper/dists"],
});
