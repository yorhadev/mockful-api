# mockful-api

A lightweight mock HTTP server for Deno. Define API routes, HTTP methods, and
response status codes in a single JSON config file. Built-in CORS, hot-reload,
and per-request status override via header.

## Usage

```bash
# Create a default mockful.json
deno task init

# Start the server (hot-reloads on config changes)
deno task start

# Start with watch mode (restarts on source changes)
deno task dev
```

The server listens on `http://localhost:3000` by default.

## Port

```bash
deno task start -- --port 8080
# or
PORT=8080 deno task start
```

## Config

Edit `mockful.json` to define your routes:

```json
{
  "/api/v1/users": {
    "GET": {
      "200": { "data": [{ "id": 1, "name": "John Doe" }] },
      "404": { "error": "Users not found" }
    },
    "POST": {
      "201": { "data": { "id": 3, "name": "New User" } },
      "400": { "error": "Invalid user data" }
    }
  }
}
```

Default status codes: `200` for GET, `201` for POST. Falls back to the first
configured status if the default is missing. Unconfigured paths/methods return
a helpful fallback message.

## Per-request status override

Set the `x-mockful-response` header to force a specific response status:

```bash
curl -H "x-mockful-response: 404" http://localhost:3000/api/v1/users
```

## Endpoints

- `GET /health` — server status
- `OPTIONS *` — CORS preflight (204)

## Development

```bash
deno task test   # run tests
deno lint        # lint
deno fmt         # format
deno check .     # typecheck
```

## License

MIT
