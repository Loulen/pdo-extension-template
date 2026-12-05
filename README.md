# PDO extension template

A starting point for an extension of [PDO](https://github.com/Loulen/prompt-driven-orchestrator),
the Prompt-Driven Orchestrator. It holds a minimal extension written with the PDO extension kit:
**one hook** (`on_event`), **one route** (`/ext/example/hello`) and **one screen** (a page in the top
bar). A PDO instance installs it while it runs, with no restart and no rebuild of PDO.

An installed extension is an executable of its own that PDO starts and talks to over a private
local channel. Its code is the same `Extension` trait a compiled-in extension implements.

```
extensions/example/
  extension.json     what a Release publishes about it: id, name, capabilities, hooks…
  Cargo.toml         a library (the Extension) and a one-line executable
  src/lib.rs         the Extension: manifest, hook, route, screen
  src/main.rs        pdo_extension_kit::run(Example::default())
  ui/src/index.jsx   the screen (React, bundled into ui/dist/ui.js)
```

**Requirements:** Rust (stable), Node.js 22+ and npm. Linux or macOS (PDO does not run installed
extensions on Windows).

## Try it

```sh
make build
```

builds each extension's screen (esbuild) and then its executable (`cargo build --release`), and puts
the result in `dist/<id>/`. Install it on a running PDO from that folder:

```sh
pdo ext install --file dist/example
pdo ext list
```

The extension is listed as running, and **Example** appears in the top bar without a reload.
You can also pick `dist/example` in Settings › Extensions › Installed › Install from a file.
Remove it with `pdo ext remove example` (its data in `~/.pdo/extensions/example/` is kept).

`make test` runs the tests, `make lint` rustfmt and clippy.

## Make it yours

1. **Rename it.** Pick an id: lowercase letters, digits and `-`, starting with a letter or a digit.
   Rename the folder `extensions/example/`, then change the name everywhere it appears:
   `id`, `name` and `bin` in `extension.json`; `name`, `[lib] name` and `[[bin]] name` in the
   extension's `Cargo.toml`; the library name in `src/main.rs`; `ID` and `NAME` in `src/lib.rs`
   (and `/ext/example/` in the doc comments). `make test` fails if `extension.json` and the code
   disagree. The id is the prefix of the extension's routes (`/ext/<id>/`) and of its data folder;
   PDO refuses an id already used by another extension, compiled or installed.
2. **Replace what it does.** `Extension` has one method per hook (`authorize`, `on_event`…), `routes`
   for HTTP routes, `ui` for the screens and `cli` for `pdo ext <id> …` verbs. The reference is in
   the PDO repository: `docs/reference/extension-api.md` and `docs/reference/extension-ui.md`.
3. **Draw the screen** in `ui/src/index.jsx`. The bundle is an ES module; `react`, `react/jsx-runtime`,
   `react-dom` and `@pdo/extension-ui` come from PDO and are not bundled. Build it against the
   React major PDO runs (19 today, `REACT_MAJOR` in `src/lib.rs`).

### Declare capabilities and hooks

`extension.json` carries what a person reads in PDO's Marketplace before installing:

| Field | Meaning |
| --- | --- |
| `id`, `name` | Must equal the extension's `manifest()` (a test checks it). |
| `description` | One sentence. |
| `bin` | The name of the executable crate (`[[bin]] name`). |
| `readme` | Path of the extension's README in the repository. |
| `capabilities` | What the extension can do, in plain words: `add screens`, `serve routes`, `read events`, `answer Authorization`… PDO shows them and asks for confirmation; it does not enforce them at run time. |
| `hooks` | The hooks of the `Extension` trait it overrides (`on_event`, `authorize`…). PDO will not call a hook that is not listed. |

The version comes from the crate (`version` in `Cargo.toml`), the Version de contrat from the kit the
crate is built against (`Cargo.lock`): you never write them twice.

## Publish

1. Raise `version` in the extension's `Cargo.toml` and commit.
2. Tag and push: `git tag v0.2.0 && git push origin v0.2.0`.
3. The `release` workflow builds the executables for the four platforms PDO ships on and publishes a
   GitHub Release carrying the files below. Nothing to configure: it uses the repository's own
   `GITHUB_TOKEN`.

A private repository works the same; whoever adds it as a Source in PDO gives a token that can read it.

### A Release

A Release is what PDO reads from a repository (a Source). For **each extension** `<id>` of the
repository it carries these assets, and no others:

| Asset | Content |
| --- | --- |
| `<id>.manifest.json` | The manifest, below. |
| `<id>-<target>` | The executable, one per platform: `<target>` is `x86_64-unknown-linux-gnu`, `aarch64-unknown-linux-gnu`, `x86_64-apple-darwin` or `aarch64-apple-darwin`. |
| `<id>-ui.js` | The screen's bundle, the same one the executable serves. |

Because every asset starts with the extension's id, **a repository can publish several extensions**:
add a folder `extensions/<other-id>/` with its own `extension.json`; each Release then lists one
manifest, one bundle and four executables per extension. The Release's tag (`v*`) names the
publication; each extension has its own `version`, and a Release may carry an extension whose version
did not change. To list the extensions of a repository, read the `*.manifest.json` assets of its
Releases.

```json
{
  "format": 1,
  "id": "example",
  "name": "Example",
  "version": "0.2.0",
  "description": "A minimal extension: one hook, one route, one screen.",
  "contract": "0.52.0",
  "capabilities": ["add screens", "serve routes", "read events"],
  "hooks": ["on_event"],
  "readme": "extensions/example/README.md",
  "ui": { "asset": "example-ui.js", "sha256": "…" },
  "executables": {
    "x86_64-unknown-linux-gnu": { "asset": "example-x86_64-unknown-linux-gnu", "sha256": "…" },
    "aarch64-unknown-linux-gnu": { "asset": "example-aarch64-unknown-linux-gnu", "sha256": "…" },
    "x86_64-apple-darwin": { "asset": "example-x86_64-apple-darwin", "sha256": "…" },
    "aarch64-apple-darwin": { "asset": "example-aarch64-apple-darwin", "sha256": "…" }
  }
}
```

- `format`: the layout of this manifest, `1`. A reader refuses a format it does not know.
- `contract`: the Version de contrat the extension is built against. Today this is the version of
  the extension API crate (`0.52.0`); PDO will switch to the two-part « Extension API » number when it
  freezes the contract, and this field carries it.
- `readme`: where the extension's own README is in the repository at the Release's tag. A
  repository with several extensions gives each its own.
- `sha256` is the hex digest of the asset, to detect a corrupt download.
- `executables` has one entry per platform, all four, or the Release is not published.

## The kit

The extension depends on the kit, `pdo-extension-kit`, and on nothing else of PDO. The kit is not on
crates.io: it is read from the PDO repository by git tag. No tag carries the kit yet, so
`extensions/example/Cargo.toml` pins the commit that introduced it (`rev = "b79dc249…"`); switch to
`tag = "v…"` as soon as a PDO release contains the kit, and rebuild.

## License

Apache License 2.0, see [LICENSE](LICENSE).
