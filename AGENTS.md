# mockful-api

Lightweight Deno HTTP mock server. Config-driven: define routes, methods, and status
codes in `mockful.json`.

## Commands

- `deno task dev` — start with `--watch` hot reload (server also watches `mockful.json`)
- `deno task start` — production start
- `deno task init` — create default `mockful.json`
- `deno task test` — run all tests
- `deno lint` — lint
- `deno check main.ts` — typecheck

No special test filters; all tests in `main_test.ts`. No formatter config (use
`deno fmt`).

## Config

`mockful.json` structure:

```
{
  "/api/v1/users": {
    "GET": {
      "200": { "data": [...] },
      "404": { "error": "..." }
    },
    "POST": {
      "201": { "data": {...} },
      "400": { "error": "..." }
    }
  }
}
```

Built-in `mockful init` scaffolds this. Server hot-reloads on file change.

## Usage

- Port: `--port` / `-p` flag, or `PORT` env var (default 3000).
- Override response status per-request: `x-mockful-response: 404` header.
- Fallback responses are auto-generated for unconfigured paths/methods/statuses.
- Health: `GET /health`.
- CORS enabled (all origins, common methods, `x-mockful-response` header).

## Architecture

Single package. Entrypoints:
- `main.ts` — CLI (init/start), accepts `--port`, `--force`
- `server.ts` — `MockServer` class (request handler, file watcher)
- `config.ts` — `MockConfig` interface, `ConfigLoader` (validate, load from disk)

Tests use `MockServer.setConfig()` directly (no disk I/O in most tests).

## VS Code

Requires `denoland.vscode-deno` extension; `deno.enable: true` in workspace
settings. No `.gitignore` — treat `mockful.json` as the primary user config.
