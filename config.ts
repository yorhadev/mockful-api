export interface MockConfig {
  [path: string]: {
    [method: string]: {
      [status: string]: unknown;
    };
  };
}

export class ConfigLoader {
  private configPath: string;
  private config: MockConfig | null = null;

  constructor(configPath: string = "mockful.json") {
    this.configPath = configPath;
  }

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

  public getConfig(): MockConfig | null {
    return this.config;
  }

  public getConfigPath(): string {
    return this.configPath;
  }
}
