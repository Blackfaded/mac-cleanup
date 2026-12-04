import { testDirectoryCleanup } from "../helpers/cleanup-cases.js";

testDirectoryCleanup({
	module: "puppeteer",
	className: "PuppeteerModule",
	targets: { "puppeteer-cache": ".cache/puppeteer" },
	preserved: [".config/puppeteer", ".cache/another-tool"],
});
