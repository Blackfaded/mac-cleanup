# mac-cleanup

A conservative interactive macOS cleanup CLI for developer-tool caches, generated data, emulators, and local models.

`mac-cleanup` finds supported cleanup candidates, calculates their estimated sizes, and lets you select exactly what to delete.

## Requirements

- macOS
- Node.js 26 or later
- Yarn 1.x (for development and building from a checkout)

Some cleanup candidates also require their native tool to be installed, such as Docker, Xcode Command Line Tools, npm, Yarn, pnpm, or Ollama.

## Local Setup

From a local checkout:

```bash
git clone https://github.com/Blackfaded/mac-cleanup.git mac-cleanup
cd mac-cleanup
yarn install
```

## Global Installation

From the checkout, build and install the command:

```bash
yarn build
npm install --global .
```

You can then run it from any directory:

```bash
mac-cleanup --help
mac-cleanup --nodejs-project-dir ~/Code --search-depth 4
```

The command requires Node.js at runtime. Ensure npm's global bin directory (`npm prefix --global` followed by `/bin` on macOS) is on your `PATH`. If you use a Node.js version manager, the global installation belongs to the active Node.js version.

After updating the checkout, run the build and global installation commands again. To uninstall:

```bash
npm uninstall --global mac-cleanup
```

To create a distributable package, run `npm pack`. Its `prepack` hook builds the CLI automatically. Install the resulting archive with `npm install --global ./mac-cleanup-0.1.0.tgz`; the package includes compiled JavaScript and installs only runtime dependencies.

## Usage

Run the interactive cleanup flow:

```bash
yarn dev
```

Node.js project discovery is opt-in. Supply directories to find outermost Node.js project roots. Each discovered project is one cleanup choice that includes its `node_modules`, Nx caches, and Turborepo caches, including those in nested workspaces and submodules.

| Option                        | Description                                                                                                                                           |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--nodejs-project-dir <path>` | Directory to search for Node.js project roots. Repeat for multiple directories; comma-separated paths are not supported.                              |
| `--search-depth <number>`     | Maximum directory depth to search for Node.js project roots. Applies only with `--nodejs-project-dir`; defaults to `5`. A direct child has depth `1`. |

```bash
yarn dev --nodejs-project-dir ~/Code --nodejs-project-dir ~/Clients --search-depth 4
```

The CLI:

1. Shows scan progress while discovering candidates and estimating sizes.
2. Groups candidates by category and sorts each group by estimated size. Use the arrow keys to browse, Space to select, and Enter to review.
3. Shows the selected targets, their consequences, and the estimated space savings.
4. Asks for confirmation before permanently deleting the selected targets. Type `y` and press Enter to confirm.

Selecting nothing, answering `n`, or pressing Enter without an answer exits without deletion.
Without an interactive terminal, the CLI lists candidates without animation or deletion prompts. Set `NO_COLOR=1` for plain text styling.

## Cleanup Targets

Candidates appear only when their required path exists and, where needed, their native command is available.

| Category         | Targets                                                                                                                                                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| JavaScript       | Individually selectable Node.js projects, each containing all `node_modules`, Nx caches, and Turborepo caches in its tree; npm cache, nvm download cache, Yarn cache, pnpm unreferenced store packages, Bun package cache, Deno cache |
| Build tools      | Gradle caches, Xcode DerivedData                                                                                                                                                                                                      |
| Apple simulators | Individually selectable iOS simulators and installed iOS runtimes                                                                                                                                                                     |
| Android          | Individually selectable Android virtual devices                                                                                                                                                                                       |
| Containers       | Docker build cache, Docker dangling images, optional unused images including tagged images                                                                                                                                            |
| Local AI         | Individually selectable Ollama models                                                                                                                                                                                                 |
| Other tools      | Pulumi provider plugins, Puppeteer browser cache, OpenCode cache, Homebrew download cache, Playwright browser downloads, individually selectable VS Code caches                                                                       |

### Additional cache modules

These modules inspect only the following default macOS locations, even if a tool is configured to use a custom cache elsewhere. Each row is a separate choice; each VS Code directory is also selectable separately. Close the affected tools and finish installs or builds before cleaning.

| Module     | Paths below `~`                                                                | Consequence / exclusions                                                                                                                                                                                 |
| ---------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bun        | `.bun/install/cache`                                                           | Packages may need downloading again. Global installations in `.bun/install/global` remain. If the cache contains a `links` global store, the entire target is skipped because projects can depend on it. |
| Deno       | `Library/Caches/deno`                                                          | Modules and compiled data are recreated. Run `deno install` again where needed; offline execution may fail until dependencies are restored. Installed binaries in `.deno/bin` remain.                    |
| Homebrew   | `Library/Caches/Homebrew`                                                      | Downloads and metadata are fetched again. Unlike `brew cleanup`, this does not remove old installed formula or cask versions.                                                                            |
| Playwright | `Library/Caches/ms-playwright`                                                 | Browser binaries must be restored with the project's `playwright install` command before running tests. `ms-playwright-mcp` profiles and their login state are never targeted.                           |
| VS Code    | `Library/Application Support/Code/Cache`, `CachedData`, `CachedExtensionVSIXs` | Quit VS Code first. Cache data is recreated; settings, workspace state, installed extensions, and other editor editions remain.                                                                          |

Docker's **unused images** choice runs `docker image prune --all --force`. It includes dangling images, so selecting both image choices is redundant. Docker preserves images referenced by existing containers, including stopped containers. Unreferenced tagged or locally built images can still be important: they must be pulled or rebuilt after removal. No container, volume, network, or Docker VM file is deleted by these image actions. Docker targets do not report the entire VM's size as reclaimable space.

The new cache modules do not inspect Paseo data, worktrees, browser profiles, or project source files. Cache removal is not a guarantee of immediately reclaimed physical space (for example, Bun may share hard-linked package files with projects).

## Safety

- Discovery and size calculation are read-only.
- There is no non-interactive deletion mode.
- Only selected targets can be deleted.
- Deletion requires an explicit yes at the final prompt. The default is no.
- Native commands manage npm, Yarn, pnpm, Docker, Xcode simulators, and Ollama data.
- Direct directory deletion is limited to explicit paths beneath the current user's home directory.
- Direct deletion rejects symbolic links, paths redirected through symbolic-link parents, and non-directory paths.
- Node.js project discovery is limited to directories explicitly provided through `--nodejs-project-dir`, which must be real directories below the current user's home directory.
- Symbolic links, unreadable directories, `.git`, and `node_modules` are not scanned while discovering project roots.
- Only matching cleanup artifacts are listed; source files are not cleanup targets.
- A failure for one selected target does not prevent the remaining selected targets from running.

## Development

```bash
# Run the CLI
yarn dev

# Compile the global CLI into dist/
yarn build

# Install development Git hooks
yarn hooks:install

# Check types
yarn typecheck

# Run all tests using temporary homes and simulated native commands
yarn test

# Run the tests for a single cleanup module
node --import tsx --test tests/modules/docker.test.ts

# Check formatting
yarn format:check

# Run lint rules
yarn lint

# Apply Biome formatting, lint, and safe fixes
yarn biome:fix
```

### Adding a module

Modules export classes implementing `CleanupModule` from `src/types.ts`. Import a module class and add an instance to the appropriate group in `src/index.ts`:

```ts
import { ExampleModule } from "./modules/example.js";

const moduleGroups: ModuleGroup[] = [
	// Other categories…
	{ label: "Example tools", modules: [new ExampleModule(program)] },
];
```

For example, `src/modules/example.ts`:

```ts
import type { Command } from "commander";

import type { CleanupModule, CleanupTarget } from "../types.js";

type ExampleOptions = { exampleCache?: string };

export class ExampleModule implements CleanupModule {
	readonly id = "example";

	constructor(protected readonly program: Command) {
		program.option("--example-cache <path>", "Cache to inspect");
	}

	async getTargets(): Promise<CleanupTarget[]> {
		const options = this.program.opts<ExampleOptions>();
		if (!options.exampleCache) return [];
		// Validate the path and return selectable cleanup targets here.
		return [];
	}
}
```

The entrypoint creates the CLI program before constructing the module groups. Every module stores the program in its constructor and adds any CLI options before argument parsing, so module-owned options are available in `--help`. Modules read parsed option values in `getTargets()`. After parsing, `program.action(cleanup)` runs the cleanup flow, which calls each module's parameterless `getTargets()` concurrently and combines their results by category. Each module owns its option types, validation, availability checks, and target definitions. Importing a module only defines its class; construction configures its CLI options without collecting or cleaning targets. Module IDs must be unique, and target IDs must be unique across all modules.

The Node.js project module in `src/modules/node-projects.ts` owns `--nodejs-project-dir` and `--search-depth`, including directory normalization and validation. Modules without CLI options still store the program with `constructor(protected readonly program: Command) {}`.

### Git hooks

Run `yarn hooks:install` once after setting up a development checkout. Lefthook installs these Git hooks:

- `pre-commit` runs linting and formatting checks.
- `commit-msg` enforces Conventional Commit messages through Commitlint.

Examples:

```text
feat: add a cleanup target
fix: reject paths outside the home directory
chore: update dependencies
```

## License

MIT. See [LICENSE](LICENSE).
