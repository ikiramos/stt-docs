# SearchTheTrend Docs

Public documentation for the SearchTheTrend MCP server, published with [Mintlify](https://mintlify.com) at **docs.searchthetrend.com**.

## Local preview

```bash
npm i -g mint
mint dev
```

Opens a live-reload preview at `http://localhost:3000`.

## Structure

- `docs.json` — site config (nav, theme, logo). The top bar and the footer are set per language.
- `style.css` — our brand on top of the Mintlify theme.
- `index.mdx` — "Connect your AI" landing.
- `limits.mdx` — plans, requests and brand scans.
- `quickstart/*` — per-client setup (Claude, ChatGPT, Claude Code, Cursor, Gemini CLI).
- `tools/reference.mdx` — **generated**, do not hand-edit.
- `playbooks/index.mdx` — copy-paste prompt recipes.

## Tools reference

`tools/reference.mdx` and `es/tools/reference.mdx` are written by `scripts/gen-tools.mjs`, from the list inside it. Edit the list, never the pages:

```bash
node scripts/gen-tools.mjs
```

When a tool is added, renamed or removed, `--check` compares the list with the live server:

```bash
MCP_URL=https://www.searchthetrend.com/api/mcp MCP_KEY=stt_xxx node scripts/gen-tools.mjs --check
```

## Deploy

Mintlify auto-deploys on every push to the default branch once the repo is connected in the Mintlify dashboard. Custom domain: add a `CNAME` for `docs` → `cname.vercel-dns.com` (Mintlify shows the exact target in Settings → Custom domain).
