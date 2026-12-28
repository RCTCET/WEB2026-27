# Agent Instructions — WEB2025-26

Before broadly scanning or grepping source files in this repository, read `graphify-out/GRAPH_REPORT.md` (and query `graphify-out/graph.json` when tracing dependencies).

- The knowledge graph is rebuilt automatically on commit by the Git `post-commit` hook into `graphify-out/`.
- Only read specific source files directly once the graph points you to the relevant modules or when editing them.
- Never place private keys, Apps Script secrets, or admin credentials in `VITE_*` variables or frontend source files.
