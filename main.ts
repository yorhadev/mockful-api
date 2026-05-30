/**
 * Mockful API — Lightweight Deno HTTP mock server.
 *
 * Config-driven: define routes, HTTP methods, and response status codes
 * in a single `mockful.json` file. Built-in CORS, hot-reload, and
 * per-request status override via the `x-mockful-response` header.
 *
 * @module
 *
 * @example
 * ```ts
 * import { MockServer } from "@yorhadev/mockful-api/server";
 *
 * const server = new MockServer(3000);
 * await server.start();
 * ```
 */
import { MockServer } from "./server.ts";

const args = Deno.args;
const command = args[0];

function createDefaultConfig(forceOverwrite: boolean): void {
  const configPath = "./mockful.json";

  try {
    Deno.statSync(configPath);
    if (!forceOverwrite) {
      console.log("mockful.json already exists. Use --force to overwrite.");
      return;
    }
  } catch {
    // file doesn't exist, proceed
  }

  const defaultConfig = {
    "/api/v1/users": {
      GET: {
        "200": {
          data: [
            { id: 1, name: "John Doe" },
            { id: 2, name: "Jane Smith" },
          ],
        },
        "404": {
          error: "Users not found",
        },
      },
      POST: {
        "201": {
          data: { id: 3, name: "New User" },
        },
        "400": {
          error: "Invalid user data",
        },
      },
    },
  };

  try {
    Deno.writeTextFileSync(configPath, JSON.stringify(defaultConfig, null, 2));
    if (forceOverwrite) {
      console.log("Overwrote existing mockful.json with default configuration");
    } else {
      console.log("Created mockful.json with example configuration");
    }
    console.log("Edit the file to customize your API responses");
    console.log('Run "mockful start" to begin mocking');
  } catch (error) {
    console.error("Error creating mockful.json:", error);
  }
}

function getEnvPort(): number | null {
  try {
    const port = Deno.env.get("PORT");
    if (port) {
      const parsed = parseInt(port);
      if (!isNaN(parsed)) return parsed;
    }
  } catch {
    // permission denied or env not available
  }
  return null;
}

function parsePort(): number {
  const portIndex = args.findIndex((a) => a === "-p" || a === "--port");
  if (portIndex !== -1 && args[portIndex + 1]) {
    const port = parseInt(args[portIndex + 1]);
    if (isNaN(port) || port < 1 || port > 65535) {
      console.error("Invalid port number. Must be between 1 and 65535.");
      Deno.exit(1);
    }
    return port;
  }
  return getEnvPort() ?? 3000;
}

async function startServer(): Promise<void> {
  const port = parsePort();

  console.log("Starting Mockful API server...\n");
  console.log(`  Port:   ${port}`);
  console.log(`  Server: http://localhost:${port}`);
  console.log(`  Health: http://localhost:${port}/health`);
  console.log("");
  console.log('Tip: Use "x-mockful-response" header to test different status codes');
  console.log("Press Ctrl+C to stop\n");

  const server = new MockServer(port);
  await server.start();
}

function showHelp(): void {
  console.log(`
Mockful API - Lightweight API mocking tool

Usage:
  mockful init [options]          Create default mockful.json configuration
  mockful start [options]         Start the mock server
  mockful --help                  Show this help message

Init Options:
  -f, --force                    Overwrite existing mockful.json

Start Options:
  -p, --port <number>            Set custom port (default: 3000)

Environment Variables:
  PORT                           Set custom port (default: 3000)

Examples:
  mockful init                   Create config file
  mockful init --force           Overwrite existing config
  mockful start                  Start on port 3000
  mockful start -p 8080          Start on port 8080
`);
}

switch (command) {
  case "init":
    createDefaultConfig(args.includes("--force") || args.includes("-f"));
    break;
  case "start":
    await startServer();
    break;
  case "--help":
  case "-h":
  case "help":
    showHelp();
    break;
  default:
    if (!command) {
      await startServer();
    } else {
      console.error(`Unknown command: ${command}`);
      console.error('Run "mockful --help" for usage information');
      Deno.exit(1);
    }
}
