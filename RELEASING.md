# Releasing mac-dev-cleanup

Publish to npm from `main` only. Feature and fix branches go through pull requests to `main`. For each release, use a short-lived branch such as `release/v1.0.1` to prepare the version bump. The release branch is merged into `main` before publishing.

1. **Prepare the release.** Branch from the latest `main` and update `version` in `package.json`. Use a patch release for compatible fixes, a minor release for compatible features, or a major release for breaking changes. npm does not allow reusing a published version.
2. **Merge the release PR.** Wait for the `macOS checks` job to pass on the PR, then merge it. Before publishing, verify that the same check passed on `main` and that the tip of `main` is the commit you intend to release.
3. **Publish from `main`.** Run the [Publish to npm workflow](.github/workflows/publish.yml) from GitHub Actions, or run the following from the repository root with the GitHub CLI installed and authenticated (`gh auth login`):

   ```bash
   npm run publish:npm
   ```

   The command starts the workflow on GitHub's `main`; local changes are not published. The workflow uses npm Trusted Publishing. `npm publish` invokes `prepack` to build the CLI and creates the archive automatically. Tests run in the regular CI workflow.
4. **Verify the release.** Check that the publish run succeeded on the intended commit and that npm reports the expected version:

   ```bash
   npm view mac-dev-cleanup version
   ```

5. **Optionally tag the release.** Create a tag such as `v1.0.1` and a GitHub Release with a short summary. Tag the commit from the successful publish run, even if `main` has moved on.
