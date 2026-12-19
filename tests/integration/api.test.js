import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../../src/app.js";

describe("HTTP API integration", () => {
  let server;
  let baseUrl;

  before(async () => {
    const config = {
      nodeEnv: "test",
      port: 0,
      appName: "cicd-test-app",
      appVersion: "0.1.0"
    };

    const extraRoutes = {
      "/test-error": {
        GET: () => {
          throw new Error("Simulated failure");
        }
      }
    };

    server = createApp(config, extraRoutes);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    await new Promise((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  });

  it("GET /health returns 200 and health payload", async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /application\/json/);

    const data = await res.json();
    assert.equal(data.status, "ok");
    assert.equal(typeof data.uptime, "number");
    assert.ok(!Number.isNaN(Date.parse(data.timestamp)));
  });

  it("GET /api/info returns 200 and service metadata", async () => {
    const res = await fetch(`${baseUrl}/api/info`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /application\/json/);

    const data = await res.json();
    assert.equal(data.name, "cicd-test-app");
    assert.equal(data.version, "0.1.0");
    assert.equal(data.environment, "test");
    assert.equal(data.nodeVersion, process.version);
  });

  it("returns 404 JSON for unknown routes", async () => {
    const res = await fetch(`${baseUrl}/does-not-exist`);
    assert.equal(res.status, 404);

    const data = await res.json();
    assert.equal(data.error, "Not Found");
  });

  it("returns 405 JSON with Allow header for unsupported methods", async () => {
    const res = await fetch(`${baseUrl}/health`, { method: "POST" });
    assert.equal(res.status, 405);
    assert.equal(res.headers.get("allow"), "GET");

    const data = await res.json();
    assert.equal(data.error, "Method Not Allowed");
  });

  it("returns 500 JSON when a route throws an unexpected error", async () => {
    const originalError = console.error;
    console.error = () => {};

    try {
      const res = await fetch(`${baseUrl}/test-error`);
      assert.equal(res.status, 500);

      const data = await res.json();
      assert.equal(data.error, "Internal Server Error");
      assert.equal(data.message, "Simulated failure");
    } finally {
      console.error = originalError;
    }
  });
});
