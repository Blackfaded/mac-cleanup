import { testDirectoryCleanup } from "../helpers/cleanup-cases.js";

testDirectoryCleanup({
	module: "android",
	className: "AndroidModule",
	targets: {
		"android-avd-Pixel_8": ".android/avd/Pixel_8.avd",
		"android-avd-Pixel_9": ".android/avd/Pixel_9.avd",
	},
	preserved: [".android/avd/metadata", ".android/debug"],
});
