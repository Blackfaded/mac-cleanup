<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Blackfaded/mac-dev-cleanup/main/docs/banner.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/Blackfaded/mac-dev-cleanup/main/docs/banner-light.png" />
  <img alt="mac-dev-cleanup — an illustrated terminal showing cleanup targets and estimated sizes" src="https://raw.githubusercontent.com/Blackfaded/mac-dev-cleanup/main/docs/banner.png" width="1200" height="340" />
</picture>

[![npm version](https://img.shields.io/npm/v/mac-dev-cleanup)](https://www.npmjs.com/package/mac-dev-cleanup)
[![CI status](https://github.com/Blackfaded/mac-dev-cleanup/actions/workflows/test_lint_format.yml/badge.svg?branch=main)](https://github.com/Blackfaded/mac-dev-cleanup/actions/workflows/test_lint_format.yml?query=branch%3Amain)
[![MIT license](https://img.shields.io/badge/license-MIT-blue)](https://github.com/Blackfaded/mac-dev-cleanup/blob/main/LICENSE)

**mac-dev-cleanup** helps you free up disk space on macOS by reviewing and removing developer-tool caches, build artifacts, and more.

## Quick start

Requires **macOS** and **Node.js 26 or later**. Run in an interactive terminal:

```bash
npm install -g mac-dev-cleanup
mac-dev-cleanup
```

**Use this software at your own risk. It is provided “as is,” without warranty of any kind, express or implied.** Confirmed deletions are permanent.

1. The scan lists available targets by category and sorts each group by estimated size.
2. Use the arrow keys to browse, **Space** to select, and **Enter** to review.
3. Check what will be removed and the estimated space savings. Type **`y`** and press **Enter** to delete the selected targets. The default is **No**.

Selecting nothing or declining confirmation exits without deleting anything. If input or output is not connected to an interactive terminal, the command only lists candidates. Set `NO_COLOR=1` for plain output.

Run `mac-dev-cleanup --help` to see the CLI options. To update, rerun the install command. To uninstall, run `npm uninstall -g mac-dev-cleanup`. If the command is not found after installing, check that `$(npm prefix -g)/bin` is on your `PATH` for the active Node.js version.

## What you can clean

Targets appear only when their data is present and any required native command is available. The scan is read-only. Reported sizes are estimates; the space actually recovered may differ.

| Category               | Cleanup targets                                                                                                                     |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| JavaScript             | npm and Yarn caches, nvm downloads, unreferenced pnpm store packages, Bun and Deno caches, and opt-in Node.js project artifacts     |
| Build tools            | Xcode DerivedData and Gradle caches                                                                                                 |
| Simulators and devices | Individual iOS simulators, installed iOS runtimes, and Android virtual devices                                                      |
| Containers             | Docker build cache, dangling images, and an optional broader cleanup of unused images                                               |
| Local AI               | Individual Ollama models                                                                                                            |
| Other tools            | Homebrew downloads, Playwright and Puppeteer browser caches, Pulumi provider plugins, OpenCode cache, and individual VS Code caches |

### Clean Node.js project artifacts

Project scanning is opt-in. Pass one `--nodejs-project-dir` per directory you want scanned:

```bash
mac-dev-cleanup --nodejs-project-dir "$HOME/Code" --nodejs-project-dir "$HOME/Clients" --search-depth 4
```

Use real directories beneath your home directory. `--search-depth` defaults to `5`; a direct child has depth `1`. Each outermost project is one choice. Selecting it removes `node_modules`, Nx caches, and Turborepo caches throughout that project, including nested workspaces and submodules. Source files are not cleanup targets. Reinstall dependencies before working on the project again.

### Review before deleting

- **Docker:** The unused-images option includes dangling images and can remove tagged or locally built images if no container references them. You may need to pull or rebuild them. Containers (including stopped ones), volumes, networks, and the Docker VM file are not removed by image cleanup.
- **Bun and Deno:** Bun’s cache is skipped if it contains a global links store. Deno modules and compiled data may need to be fetched again before you can work offline.
- **Homebrew, Playwright, and VS Code:** Homebrew download cleanup keeps installed formulae and casks. Playwright browser binaries must be reinstalled for affected projects. Quit VS Code before clearing its caches; settings, workspace state, and extensions are kept.
- **Filesystem:** Direct directory deletion is limited to explicit paths beneath your home directory. It rejects symlinks, paths reached through symlinked parents, and non-directory targets. Some modules use the tool’s own cleanup command instead.

## Development

Use Node.js 26+ and Yarn Classic (1.x) for a development checkout:

```bash
git clone https://github.com/Blackfaded/mac-dev-cleanup.git
cd mac-dev-cleanup
yarn install --frozen-lockfile
yarn dev --help
```

Run `yarn test`, `yarn typecheck`, `yarn lint`, and `yarn format:check` before submitting changes. `yarn build` compiles the CLI into `dist/`. Run `yarn hooks:install` to enable the lint, formatting, and Conventional Commit hooks.

To add a cleanup module, implement [`CleanupModule`](https://github.com/Blackfaded/mac-dev-cleanup/blob/main/src/types.ts), put the implementation in `src/modules/`, and register an instance in the appropriate group in [`src/index.ts`](https://github.com/Blackfaded/mac-dev-cleanup/blob/main/src/index.ts). Keep discovery read-only and use unique module and target IDs.

## License

[MIT](https://github.com/Blackfaded/mac-dev-cleanup/blob/main/LICENSE).
