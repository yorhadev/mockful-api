import { ConfigLoader, type MockConfig } from "./config.ts";

export class MockServer {
  private port: number;
  private configLoader: ConfigLoader;
  private config: MockConfig | null;
  private abortController: AbortController;
  private watcher: Deno.FsWatcher | null = null;

  constructor(port: number = 3000) {
    this.port = port;
    this.configLoader = new ConfigLoader();
    this.config = this.configLoader.load();
    this.abortController = new AbortController();
  }

  handler = (req: Request): Response => {
    const url = new URL(req.url);
    const path = url.pathname;
    const method = req.method.toUpperCase();
    const overrideStatus = req.headers.get("x-mockful-response");

    if (method === "OPTIONS") {
      return this.corsPreflight();
    }

    if (overrideStatus && isNaN(Number(overrideStatus))) {
      return new Response(JSON.stringify({
        message: `Invalid x-mockful-response header: "${overrideStatus}". Must be a numeric status code.`,
      }), { status: 400, headers: this.defaultHeaders() });
    }

    if (path === "/health") {
      const body = {
        status: "ok",
        message: "Mockful API is running",
        configLoaded: this.config !== null,
      };
      console.log(`📥 ${method} ${path}`);
      const headers = this.defaultHeaders();
      return new Response(JSON.stringify(body), { status: 200, headers });
    }

    let responseBody: unknown;
    let statusCode: number;

    if (this.config && this.config[path]) {
      const methodConfig = this.config[path];

      if (methodConfig[method]) {
        const statusConfig = methodConfig[method];

        if (overrideStatus) {
          if (statusConfig[overrideStatus]) {
            statusCode = parseInt(overrideStatus);
            responseBody = statusConfig[overrideStatus];
          } else {
            statusCode = 200;
            responseBody = {
              message:
                `Please create a response for ${method} ${path} with status ${overrideStatus} in mockful.json`,
            };
          }
        } else {
          const defaultStatus = method === "POST" ? "201" : "200";
          if (statusConfig[defaultStatus]) {
            statusCode = parseInt(defaultStatus);
            responseBody = statusConfig[defaultStatus];
          } else {
            const statusKeys = Object.keys(statusConfig);
            if (statusKeys.length === 0) {
              statusCode = 200;
              responseBody = {
                message: `No status codes configured for ${method} ${path} in mockful.json`,
              };
            } else {
              const firstStatus = statusKeys[0];
              statusCode = parseInt(firstStatus);
              responseBody = statusConfig[firstStatus];
            }
          }
        }
      } else {
        statusCode = 200;
        responseBody = {
          message: `Please create a response for ${method} ${path} in mockful.json`,
        };
      }
    } else {
      statusCode = 200;
      responseBody = {
        message: `Please create a response for ${method} ${path} in mockful.json`,
      };
    }

    const logOverride = overrideStatus ? ` (override: ${overrideStatus})` : "";
    console.log(`📥 ${method} ${path}${logOverride}`);
    console.log(`📤 ${statusCode}`);

    const headers = this.defaultHeaders();
    if (responseBody === null) {
      return new Response(null, { status: statusCode, headers });
    }
    return new Response(JSON.stringify(responseBody), {
      status: statusCode,
      headers,
    });
  };

  private corsPreflight(): Response {
    const headers = this.defaultHeaders();
    return new Response(null, { status: 204, headers });
  }

  private defaultHeaders(): Headers {
    return new Headers({
      "content-type": "application/json",
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, POST, PUT, DELETE, PATCH, OPTIONS",
      "access-control-allow-headers": "Content-Type, x-mockful-response",
    });
  }

  public setConfig(config: MockConfig | null): void {
    this.config = config;
  }

  public async start(): Promise<void> {
    this.startWatching();

    await Deno.serve(
      {
        port: this.port,
        signal: this.abortController.signal,
      },
      this.handler,
    );

    this.watcher?.close();
  }

  private startWatching(): void {
    (async () => {
      try {
        this.watcher = Deno.watchFs(this.configLoader.getConfigPath());
        for await (const event of this.watcher) {
          if (event.kind === "modify" || event.kind === "create") {
            console.log("🔄 Config file changed, reloading...");
            const newConfig = this.configLoader.load();
            this.config = newConfig;
            if (newConfig) {
              console.log("✅ Configuration reloaded successfully");
            } else {
              console.log("❌ Failed to reload configuration");
            }
          }
        }
      } catch {
        // watcher closed
      }
    })();
  }

  public stop(): void {
    this.abortController.abort();
    this.watcher?.close();
  }
}
