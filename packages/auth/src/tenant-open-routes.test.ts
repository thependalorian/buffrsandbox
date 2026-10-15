import { describe, expect, it } from "vitest";
import { createTenantMiddleware } from "./index.js";

const run = async (mw: ReturnType<typeof createTenantMiddleware>, method: string, path: string) => {
  let status = 0;
  let nexted = false;
  const res = { status: (c: number) => { status = c; return { json: () => undefined }; }, json: () => undefined };
  await mw({ headers: {}, method, path }, res, () => { nexted = true; });
  return { status, nexted };
};

describe("createTenantMiddleware open routes", () => {
  const mw = createTenantMiddleware({ openRoutes: ["POST /token", "GET /.well-known/*"] });

  it("lets a listed route through without a session", async () => {
    expect((await run(mw, "POST", "/token")).nexted).toBe(true);
    expect((await run(mw, "GET", "/.well-known/openid-configuration")).nexted).toBe(true);
  });

  it("still requires a session for everything else, including the same path with another method", async () => {
    expect((await run(mw, "GET", "/token")).status).toBe(401);
    expect((await run(mw, "POST", "/introspect")).status).toBe(401);
    expect((await run(createTenantMiddleware(), "POST", "/token")).status).toBe(401);
  });
});
