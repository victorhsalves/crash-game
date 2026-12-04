import { describe, expect, it } from "bun:test";
import { normalizeRoute } from "../src/contracts/route";

describe("normalizeRoute", () => {
  it("replaces numeric segments with :id", () => {
    expect(normalizeRoute("/rounds/42")).toBe("/rounds/:id");
  });

  it("replaces UUID segments with :id", () => {
    expect(normalizeRoute("/bets/9331602b-7c37-4d1f-bc83-fcebf03a0718/verify")).toBe("/bets/:id/verify");
  });

  it("replaces long hex segments with :id", () => {
    expect(normalizeRoute("/rounds/a3f9c0d1e2b4a5f6c7d8")).toBe("/rounds/:id");
  });

  it("drops query string and hash", () => {
    expect(normalizeRoute("/auth/callback?code=secret&state=x#frag")).toBe("/auth/callback");
  });

  it("keeps at most 6 segments", () => {
    expect(normalizeRoute("/a/b/c/d/e/f/g/h")).toBe("/a/b/c/d/e/f");
  });

  it("returns / for the root", () => {
    expect(normalizeRoute("/")).toBe("/");
    expect(normalizeRoute("")).toBe("/");
  });
});
