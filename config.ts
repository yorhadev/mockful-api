/**
 * Config types and loader for mockful-api.
 *
 * @module
 *
 * @example
 * ```ts
 * import { ConfigLoader } from "@yorhadev/mockful-api/config";
 *
 * const loader = new ConfigLoader("mockful.json");
 * const config = loader.load();
 * ```
 */
/**
 * Configuration shape for mockful-api.
 * Maps URL paths → HTTP methods → status codes → response bodies.
 */
export interface MockConfig {
  [path: string]: {
    [method: string]: {
      [status: string]: unknown;
    };
  };
}

/** Loads and validates mockful.json configuration from disk. */
export class ConfigLoader {
  private configPath: string;
  private config: MockConfig | null = null;

  /** Create a new ConfigLoader with the given config file path. */
  constructor(configPath: string = "mockful.json") {
    this.configPath = configPath;
  }

  /** Load and validate the config file from disk. Returns null on failure. */
  public load(): MockConfig | null {
    try {
      const content = Deno.readTextFileSync(this.configPath);
      const parsed = JSON.parse(content);
      this.config = this.validate(parsed) ? parsed : null;
      if (this.config) {
        console.log(`Config loaded from: ${this.configPath}`);
      } else {
        console.error(`Error: Invalid config structure in ${this.configPath}`);
      }
      return this.config;
    } catch (error) {
      if (error instanceof Deno.errors.NotFound) {
        console.log(`Config file not found: ${this.configPath}`);
      } else {
        console.error(`Error loading config: ${error}`);
      }
      return null;
    }
  }

  private validate(config: unknown): config is MockConfig {
    if (typeof config !== "object" || config === null || Array.isArray(config)) return false;
    for (const [_path, methods] of Object.entries(config as Record<string, unknown>)) {
      if (typeof methods !== "object" || methods === null || Array.isArray(methods)) return false;
      for (const [_method, statuses] of Object.entries(methods as Record<string, unknown>)) {
        if (typeof statuses !== "object" || statuses === null || Array.isArray(statuses)) return false;
      }
    }
    return true;
  }

  /** Return the currently loaded config, or null if not loaded. */
  public getConfig(): MockConfig | null {
    return this.config;
  }

  /** Return the path to the config file. */
  public getConfigPath(): string {
    return this.configPath;
  }
}
