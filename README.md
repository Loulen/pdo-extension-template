# PDO extension template (archived)

**This repository is archived.** The example extension it held now lives in
[`Loulen/pdo-extensions`](https://github.com/Loulen/pdo-extensions), the repository of PDO's open
source extensions, under
[`extensions/example`](https://github.com/Loulen/pdo-extensions/tree/main/extensions/example).
It builds there against the current extension kit, with the tooling that publishes an extension
(a tag `<id>-v<version>`, an immutable Release, an index PDO reads).

To start an extension of your own, follow
[Take it out into your own repository](https://github.com/Loulen/pdo-extensions/tree/main/extensions/example#take-it-out-into-your-own-repository)
in the example's README, and the guide in the PDO repository:
[`docs/reference/extension-development.md`](https://github.com/Loulen/prompt-driven-orchestrator/blob/main/docs/reference/extension-development.md).

The code below this commit is the template as it was: it publishes Releases that a current PDO no
longer reads (PDO reads a Source's index, `pdo-index.json`), and it pins an older kit.

## License

Apache License 2.0, see [LICENSE](LICENSE).
