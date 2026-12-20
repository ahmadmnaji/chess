import { afterAll, beforeAll, expect, test } from "bun:test";
import { loadApp, postJson, startMoveGenerator } from "./generator-fixture.js";

let generator;
let app;

beforeAll(async () => {
  generator = await startMoveGenerator();
  app = await loadApp(generator.address);
});

afterAll(async () => {
  await generator?.stop();
});

test("only routes that need the move generator fail when it stops", async () => {
  const created = await app.request("/api/games", { method: "POST" });
  expect(created.status).toBe(201);
  const game = await created.json();
  const path = `/api/games/${game.id}`;
  await generator.stop();
  generator = undefined;

  const unavailable = [
    () => app.request("/api/games", { method: "POST" }),
    () => app.request(`${path}/legal-moves?from=g1`),
    () => postJson(app, `${path}/moves`, { from: "e2", to: "e4" }),
    () => postJson(app, `${path}/engine-move`, { depth: 1 }),
    () => app.request("/api/moves?from=g1"),
    () => app.request("/api/move?from=e2&to=e4"),
    () => app.request("/api/engine-move?depth=1"),
  ];
  for (const request of unavailable) {
    const response = await request();
    expect(response.status).toBe(503);
    expect(await response.json()).toHaveProperty("error");
  }

  const stored = await app.request(path);
  expect(stored.status).toBe(200);
  expect(await stored.json()).toEqual(game);
  expect((await app.request("/api/board")).status).toBe(200);
});
