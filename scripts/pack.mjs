#!/usr/bin/env node
// Builds and packages the extensions of this repository.
//
//   node scripts/pack.mjs ui                      bundle each extension's screen
//   node scripts/pack.mjs stage                   dist/<id>/ from target/release/, installable from a file
//   node scripts/pack.mjs collect --target <T>    release/<id>-<T> from target/<T>/release/
//   node scripts/pack.mjs manifests               release/<id>.manifest.json and release/<id>-ui.js
//
// An extension is a folder `extensions/<id>/` with an `extension.json` (see README.md).
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The platforms PDO publishes binaries for.
const TARGETS = [
  "x86_64-unknown-linux-gnu",
  "aarch64-unknown-linux-gnu",
  "x86_64-apple-darwin",
  "aarch64-apple-darwin",
];
// Provided by PDO at run time, never bundled.
const SHARED = ["react", "react/jsx-runtime", "react-dom", "@pdo/extension-ui"];
const RELEASE = "release";

const extensions = readdirSync("extensions", { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(join("extensions", entry.name, "extension.json")))
  .map((entry) => {
    const dir = join("extensions", entry.name);
    const meta = JSON.parse(readFileSync(join(dir, "extension.json"), "utf8"));
    const cargo = readFileSync(join(dir, "Cargo.toml"), "utf8");
    const version = /^version\s*=\s*"([^"]+)"/m.exec(cargo)?.[1];
    if (!version) throw new Error(`${dir}/Cargo.toml has no version`);
    return { dir, version, ...meta };
  });

const sha256 = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
const arg = (name) => {
  const at = process.argv.indexOf(name);
  return at < 0 ? undefined : process.argv[at + 1];
};

const commands = {
  async ui() {
    for (const ext of extensions) {
      await build({
        entryPoints: [join(ext.dir, "ui/src/index.jsx")],
        outfile: join(ext.dir, "ui/dist/ui.js"),
        bundle: true,
        format: "esm",
        jsx: "automatic",
        external: SHARED,
        legalComments: "none",
      });
      console.log(`ui: ${ext.dir}/ui/dist/ui.js`);
    }
  },

  stage() {
    for (const ext of extensions) {
      const out = join("dist", ext.id);
      mkdirSync(out, { recursive: true });
      copyFileSync(join("target/release", ext.bin), join(out, "extension"));
      copyFileSync(join(ext.dir, "ui/dist/ui.js"), join(out, "ui.js"));
      console.log(`stage: ${out}/ (extension, ui.js)`);
    }
  },

  collect() {
    const target = arg("--target");
    if (!TARGETS.includes(target)) throw new Error(`--target must be one of ${TARGETS.join(", ")}`);
    mkdirSync(RELEASE, { recursive: true });
    for (const ext of extensions) {
      copyFileSync(join("target", target, "release", ext.bin), join(RELEASE, `${ext.id}-${target}`));
    }
  },

  manifests() {
    for (const ext of extensions) {
      const executables = {};
      for (const target of TARGETS) {
        const asset = `${ext.id}-${target}`;
        const path = join(RELEASE, asset);
        if (!existsSync(path)) throw new Error(`${path} is missing: every platform must be built`);
        executables[target] = { asset, sha256: sha256(path) };
      }
      const uiAsset = `${ext.id}-ui.js`;
      copyFileSync(join(ext.dir, "ui/dist/ui.js"), join(RELEASE, uiAsset));
      const manifest = {
        format: 1,
        id: ext.id,
        name: ext.name,
        version: ext.version,
        description: ext.description,
        // The Version de contrat the extension is built against: what its
        // manifest's `api_version` says (a test pins them together).
        contract: contractOf(ext),
        capabilities: ext.capabilities,
        hooks: ext.hooks,
        readme: ext.readme,
        ui: { asset: uiAsset, sha256: sha256(join(RELEASE, uiAsset)) },
        executables,
      };
      writeFileSync(join(RELEASE, `${ext.id}.manifest.json`), JSON.stringify(manifest, null, 2) + "\n");
      console.log(`manifest: ${RELEASE}/${ext.id}.manifest.json (${ext.id} ${ext.version})`);
    }
  },
};

// The kit pins the extension API; read its version from the lockfile.
function contractOf() {
  const lock = readFileSync("Cargo.lock", "utf8");
  const found = /name = "pdo-extension-api"\nversion = "([^"]+)"/.exec(lock);
  if (!found) throw new Error("Cargo.lock does not pin pdo-extension-api: run `cargo build` first");
  return found[1];
}

const command = commands[process.argv[2]];
if (!command) {
  console.error(`usage: node scripts/pack.mjs ${Object.keys(commands).join("|")}`);
  process.exit(2);
}
await command();
