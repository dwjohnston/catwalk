---
name: github-actions-docs-and-changesets
description: Set up or audit a TypeScript npm package's CI/release pipeline with Changesets for versioning, publishing to npm via GitHub Actions (OIDC trusted publishing) with `rc` and `/preview` prereleases, and versioned VitePress docs deployed to GitHub Pages.
---

# npm publishing with Changesets + versioned VitePress docs

This skill assumes:

- GitHub Actions for CI
- npm for publishing
- VitePress for docs, in `docs/`
- Bun, pinned in `.bun-version`

Templates for every file are in [templates/](templates/). Copy them, then adapt the package name, site root and scripts. The reference implementation is Thunderjar's `.github/workflows/` and `scripts/`.

## Behaviour to reproduce

| Concern | Behaviour |
|---|---|
| PR checks | Lint, typecheck, test, and a build of the versioned docs, on every PR. |
| Merge to main | Publishes nothing. Builds, and updates the release PRs. |
| Stable | Changesets keeps a "🚀 Release Version x.y.z" PR open. Merging it publishes to npm `latest`, tags `vx.y.z`, and deploys the docs. |
| Release candidate | A "Release candidate vx.y.z" PR, from `release-candidate/main`, changes only `.release/rc.json`. Merging it publishes `x.y.z-rc.N` to npm `rc` and creates a GitHub prerelease. It closes itself when no pending changesets are left outside an RC. |
| Preview | A `/preview` comment on a PR, by someone with write access, publishes `x.y.z-preview-<sha>` to npm `preview` and comments the install command. `/preview <sha>` pins the commit. |
| Docs | Every stable tag is published, with a version switcher. RC and preview tags are skipped. Tags with identical docs share one build. |

## Files to create

| Template | Destination |
|---|---|
| `templates/ci.yml` | `.github/workflows/ci.yml` |
| `templates/release.yml` | `.github/workflows/release.yml` |
| `templates/docs.yml` | `.github/workflows/docs.yml` |
| `templates/changeset-config.json` | `.changeset/config.json` |
| `templates/scripts/release-versions.ts` | `scripts/release-versions.ts` |
| `templates/scripts/build-versioned-docs.ts` | `scripts/build-versioned-docs.ts` |
| `templates/theme/*` | `docs/.vitepress/theme/` |

Then replace the placeholders:

- `__PACKAGE_NAME__` in `release.yml`: the npm package name.
- `__REPO_NAME__` in `build-versioned-docs.ts`: the GitHub Pages base path.

## Why the release workflow looks the way it does

- **Everything that publishes is in `release.yml`.** npm trusted publishing trusts one workflow file per package.
- **Previews go through `workflow_dispatch`.** npm won't exchange an OIDC token from an `issue_comment` run, so the comment run dispatches the same workflow.
- **The PR's code never runs beside a publish token.** `preview-build` packs the tarball with read-only permissions. `preview-publish` checks the tarball's name, version, `tag` and `publishConfig` before publishing it.
- **The docs deploy is called, not triggered.** Tags pushed with `GITHUB_TOKEN` don't trigger other workflows, so `release.yml` calls `docs.yml` when `published` is true.
- **RC steps can be re-run.** Each step checks whether it's already done, e.g. the version is already on npm.

## How the versioned docs work

- `build-versioned-docs.ts` builds each stable tag (`vX.Y.Z`) into `.versioned-docs/dist`, plus the latest at the site root.
- It hashes `SOURCE_DIRS` at each tag, ignoring the theme, tests and `package.json`. Tags with the same hash build once, at the oldest tag's URL. Newer tags get one redirect page per page, so deep links keep working.
- Every version is built with the current theme, so old versions get the switcher too. `versions.json` feeds it.
- A docs change only goes live with a release. To fix the published docs, add a patch changeset.
- If pages are generated from the code (e.g. a CLI reference), add `src/` to `SOURCE_DIRS` and run the generator in `prepareSource`.

## package.json requirements

```json
{
  "scripts": {
    "build": "tsc -p tsconfig.build.json",
    "lint": "oxlint",
    "test": "bun test",
    "typecheck": "tsc --noEmit",
    "docs:dev": "vitepress dev docs",
    "docs:build": "vitepress build docs",
    "docs:build:versions": "bun scripts/build-versioned-docs.ts",
    "docs:preview": "vitepress preview docs",
    "changeset": "changeset",
    "version": "changeset version",
    "release": "changeset publish"
  },
  "devDependencies": {
    "@changesets/cli": "^2.31.0",
    "@changesets/get-release-plan": "^4.0.16",
    "commander": "^15.0.0",
    "vitepress": "^2.0.0-alpha.18"
  }
}
```

- `build` is package-specific. Keep the one the project has.
- `package.json` needs `repository.url` matching the GitHub repo, for trusted publishing, and `publishConfig: { "access": "public" }`. `preview-publish` refuses any other `publishConfig`.

## Versioning while in 0.x

Changesets applies bump types literally, so shift each one down a level yourself.

| Change | Changeset type |
|---|---|
| Breaking | `minor` |
| Feature or fix | `patch` |

Never use `major` until you decide to release 1.0.0. Put this rule in the project's AGENTS.md.

## One-time setup the user must do

1. **npm trusted publisher:** package settings → Trusted Publisher → GitHub Actions, with the repo and workflow file `release.yml`. The package must already exist on npm.
2. **GitHub Pages:** Settings → Pages → Source: "GitHub Actions".
3. **Actions permissions:** Settings → Actions → General: allow GitHub Actions to create and approve pull requests, or the release PRs can't open.
4. **A first stable tag:** `build-versioned-docs.ts` fails with no `vX.Y.Z` tag.

Tell the user about these rather than assuming they're done.

## Authoring a change

```sh
bun run changeset      # pick the bump, write a summary, commit the .md
```

Comment `/preview` on the PR to try the package before merging.
