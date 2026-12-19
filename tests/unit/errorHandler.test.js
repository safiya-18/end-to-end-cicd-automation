import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { handleError } from "../../src/middleware/errorHandler.js";

function createMockRes() {
  return {
    statusCode: null,
    headers: null,
    body: "",
    writableEnded: false,
    writeHead(code, headers) {
      this.statusCode = code;
      this.headers = headers;
    },
    end(chunk) {
      this.body = chunk;
      this.writableEnded = true;
    }
  };
}

describe("handleError", () => {
  it("hides error details in production for 500 errors", () => {
    const res = createMockRes();
    const originalError = console.error;
    console.error = () => {};

    try {
      handleError(new Error("Database password leaked"), res, "production");
    } finally {
      console.error = originalError;
    }

    assert.equal(res.statusCode, 500);
    const parsed = JSON.parse(res.body);
    assert.equal(parsed.error, "Internal Server Error");
    assert.equal(parsed.message, undefined);
  });

  it("uses custom statusCode when provided on error", () => {
    const res = createMockRes();
    const err = new Error("Bad input");
    err.statusCode = 400;

    handleError(err, res, "development");

    assert.equal(res.statusCode, 400);
    const parsed = JSON.parse(res.body);
    assert.equal(parsed.error, "Bad input");
  });

  it("does not write again if response has already ended", () => {
    const res = createMockRes();
    res.writableEnded = true;
    const err = new Error("Late error");
    err.statusCode = 400;

    handleError(err, res, "development");

    assert.equal(res.statusCode, null);
    assert.equal(res.body, "");
  });
});
