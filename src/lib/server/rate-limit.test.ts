import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clientIp, createRateLimiter } from "./rate-limit";

describe("createRateLimiter", () => {
  it("allows up to the limit, then asks the caller to wait", () => {
    const limiter = createRateLimiter({ limit: 3, windowMs: 60_000 });
    for (let i = 0; i < 3; i++) assert.equal(limiter.check("ip").ok, true);
    const blocked = limiter.check("ip");
    assert.equal(blocked.ok, false);
    assert.ok(!blocked.ok && blocked.retryAfterSec > 0 && blocked.retryAfterSec <= 60);
  });

  it("tracks each key separately", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000 });
    assert.equal(limiter.check("a").ok, true);
    assert.equal(limiter.check("b").ok, true);
    assert.equal(limiter.check("a").ok, false);
  });
});

describe("clientIp", () => {
  it("uses the first x-forwarded-for address", () => {
    const req = new Request("http://x", { headers: { "x-forwarded-for": "1.2.3.4, 10.0.0.1" } });
    assert.equal(clientIp(req), "1.2.3.4");
  });
});
