import { assertEquals } from "@std/assert";
import { MockServer } from "./server.ts";
import { ConfigLoader } from "./config.ts";

Deno.test("GET returns configured 200 response", async () => {
  const server = new MockServer(0);
  server.setConfig({
    "/api/test": {
      GET: {
        "200": { message: "ok" },
      },
    },
  });

  const res = server.handler(new Request("http://localhost/api/test"));
  const body = await res.json();
  assertEquals(body.message, "ok");
  assertEquals(res.status, 200);
});

Deno.test("GET returns configured body", async () => {
  const server = new MockServer(0);
  server.setConfig({
    "/api/test": {
      GET: {
        "200": { data: [{ id: 1, name: "test" }] },
      },
    },
  });

  const res = server.handler(new Request("http://localhost/api/test"));
  const body = await res.json();
  assertEquals(body.data[0].id, 1);
  assertEquals(body.data[0].name, "test");
});

Deno.test("header override returns different status", async () => {
  const server = new MockServer(0);
  server.setConfig({
    "/api/test": {
      GET: {
        "200": { message: "ok" },
        "404": { error: "not found" },
      },
    },
  });

  const req = new Request("http://localhost/api/test", {
    headers: { "x-mockful-response": "404" },
  });
  const res = server.handler(req);
  assertEquals(res.status, 404);
  const body = await res.json();
  assertEquals(body.error, "not found");
});

Deno.test("unconfigured path returns fallback message", async () => {
  const server = new MockServer(0);
  server.setConfig({
    "/api/test": {
      GET: {
        "200": { message: "ok" },
      },
    },
  });

  const res = server.handler(new Request("http://localhost/unknown"));
  const body = await res.json();
  assertEquals(
    body.message,
    "Please create a response for GET /unknown in mockful.json",
  );
});

Deno.test("unconfigured method returns fallback message", async () => {
  const server = new MockServer(0);
  server.setConfig({
    "/api/test": {
      GET: {
        "200": { message: "ok" },
      },
    },
  });

  const res = server.handler(
    new Request("http://localhost/api/test", { method: "POST" }),
  );
  const body = await res.json();
  assertEquals(
    body.message,
    "Please create a response for POST /api/test in mockful.json",
  );
});

Deno.test("unconfigured override status returns fallback", async () => {
  const server = new MockServer(0);
  server.setConfig({
    "/api/test": {
      GET: {
        "200": { message: "ok" },
      },
    },
  });

  const req = new Request("http://localhost/api/test", {
    headers: { "x-mockful-response": "500" },
  });
  const res = server.handler(req);
  const body = await res.json();
  assertEquals(
    body.message,
    "Please create a response for GET /api/test with status 500 in mockful.json",
  );
});

Deno.test("health endpoint", async () => {
  const server = new MockServer(0);
  server.setConfig({
    "/api/test": {
      GET: {
        "200": { message: "ok" },
      },
    },
  });

  const res = server.handler(new Request("http://localhost/health"));
  const body = await res.json();
  assertEquals(body.status, "ok");
  assertEquals(body.message, "Mockful API is running");
  assertEquals(body.configLoaded, true);
});

Deno.test("health shows config not loaded", async () => {
  const server = new MockServer(0);
  server.setConfig(null);

  const res = server.handler(new Request("http://localhost/health"));
  const body = await res.json();
  assertEquals(body.configLoaded, false);
});

Deno.test("CORS headers on responses", () => {
  const server = new MockServer(0);
  server.setConfig({
    "/api/test": {
      GET: {
        "200": { message: "ok" },
      },
    },
  });

  const res = server.handler(new Request("http://localhost/api/test"));
  assertEquals(res.headers.get("access-control-allow-origin"), "*");
  assertEquals(
    res.headers.get("access-control-allow-methods"),
    "GET, POST, PUT, DELETE, PATCH, OPTIONS",
  );
  assertEquals(
    res.headers.get("access-control-allow-headers"),
    "Content-Type, x-mockful-response",
  );
});

Deno.test("OPTIONS preflight returns 204", () => {
  const server = new MockServer(0);
  const res = server.handler(
    new Request("http://localhost/api/test", { method: "OPTIONS" }),
  );
  assertEquals(res.status, 204);
  assertEquals(res.headers.get("access-control-allow-origin"), "*");
});

Deno.test("POST uses 201 as default status", async () => {
  const server = new MockServer(0);
  server.setConfig({
    "/api/test": {
      POST: {
        "201": { data: { id: 1 } },
      },
    },
  });

  const res = server.handler(
    new Request("http://localhost/api/test", { method: "POST" }),
  );
  assertEquals(res.status, 201);
  const body = await res.json();
  assertEquals(body.data.id, 1);
});

Deno.test("uses first available status when default missing", async () => {
  const server = new MockServer(0);
  server.setConfig({
    "/api/test": {
      GET: {
        "404": { error: "not found" },
      },
    },
  });

  const res = server.handler(new Request("http://localhost/api/test"));
  assertEquals(res.status, 404);
  const body = await res.json();
  assertEquals(body.error, "not found");
});

Deno.test("no config at all returns fallback", async () => {
  const server = new MockServer(0);
  server.setConfig(null);

  const res = server.handler(new Request("http://localhost/anything"));
  const body = await res.json();
  assertEquals(
    body.message,
    "Please create a response for GET /anything in mockful.json",
  );
});

Deno.test("content-type is application/json", () => {
  const server = new MockServer(0);
  server.setConfig({
    "/api/test": {
      GET: {
        "200": { ok: true },
      },
    },
  });

  const res = server.handler(new Request("http://localhost/api/test"));
  assertEquals(res.headers.get("content-type"), "application/json");
});

Deno.test("ConfigLoader loads from file", () => {
  const testConfig = JSON.stringify({
    "/api/test": {
      GET: { "200": { ok: true } },
    },
  });
  const tempPath = "./test-mockful.json";
  Deno.writeTextFileSync(tempPath, testConfig);

  const loader = new ConfigLoader(tempPath);
  const config = loader.load();
  const body = config?.["/api/test"]?.GET?.["200"] as Record<string, boolean>;
  assertEquals(body?.ok, true);

  Deno.removeSync(tempPath);
});

Deno.test("ConfigLoader returns null for missing file", () => {
  const loader = new ConfigLoader("./nonexistent.json");
  const config = loader.load();
  assertEquals(config, null);
});

Deno.test("empty status config returns fallback message", async () => {
  const server = new MockServer(0);
  server.setConfig({
    "/api/test": {
      GET: {},
    },
  });

  const res = server.handler(new Request("http://localhost/api/test"));
  const body = await res.json();
  assertEquals(
    body.message,
    "No status codes configured for GET /api/test in mockful.json",
  );
  assertEquals(res.status, 200);
});

Deno.test("invalid override header returns 400", async () => {
  const server = new MockServer(0);
  server.setConfig({
    "/api/test": {
      GET: {
        "200": { ok: true },
      },
    },
  });

  const req = new Request("http://localhost/api/test", {
    headers: { "x-mockful-response": "abc" },
  });
  const res = server.handler(req);
  assertEquals(res.status, 400);
  const body = await res.json();
  assertEquals(
    body.message,
    'Invalid x-mockful-response header: "abc". Must be a numeric status code.',
  );
});

Deno.test("ConfigLoader rejects array status config", () => {
  const loader = new ConfigLoader("./test-mockful-array.json");
  Deno.writeTextFileSync(
    "./test-mockful-array.json",
    JSON.stringify({
      "/api/test": {
        GET: [],
      },
    }),
  );
  const config = loader.load();
  assertEquals(config, null);
  Deno.removeSync("./test-mockful-array.json");
});
