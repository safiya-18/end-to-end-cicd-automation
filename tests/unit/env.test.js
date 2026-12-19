import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../../src/config/env.js";

describe("loadConfig", () => {
  it("returns default values when environment variables are omitted", () => {
    const config = loadConfig({});
    assert.equal(config.port, 3000);
    assert.equal(config.nodeEnv, "development");
    assert.equal(config.appName, "cicd-automation-platform");
    assert.equal(config.appVersion, "0.1.0");
  });

  it("reads custom valid environment values", () => {
    const config = loadConfig({
      PORT: "8080",
      NODE_ENV: "production",
      APP_NAME: "custom-service",
      APP_VERSION: "1.2.3"
    });
    assert.equal(config.port, 8080);
    assert.equal(config.nodeEnv, "production");
    assert.equal(config.appName, "custom-service");
    assert.equal(config.appVersion, "1.2.3");
  });

  it("throws an error for non-numeric, empty, or out-of-range PORT", () => {
    assert.throws(() => loadConfig({ PORT: "" }), /Invalid PORT/);
    assert.throws(() => loadConfig({ PORT: "   " }), /Invalid PORT/);
    assert.throws(() => loadConfig({ PORT: "abc" }), /Invalid PORT/);
    assert.throws(() => loadConfig({ PORT: "0" }), /Invalid PORT/);
    assert.throws(() => loadConfig({ PORT: "70000" }), /Invalid PORT/);
  });
});
