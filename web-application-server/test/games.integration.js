import assert from "node:assert/strict";
import { afterAll, beforeAll, expect, test } from "bun:test";
import { GameBusyError, IllegalMoveError, InvalidInputError } from "../src/errors.js";
import { START_FEN } from "../src/fen.js";
import { loadApp, postJson, startMoveGenerator } from "./generator-fixture.js";

const CUSTOM_FEN = "8/5k2/8/8/4P3/8/8/4K3 b - e3 0 10";
const BEFORE_MATE_FEN = "7k/8/5KQ1/8/8/8/8/8 w - - 0 1";
const WHITE_MOVE = { from: "e2", to: "e4" };
let generator;
let app;
let gameModel;

beforeAll(async () => {
  generator = await startMoveGenerator();
  app = await loadApp(generator.address);
  gameModel = await import("../src/model/games.js");
});

afterAll(async () => {
  await generator?.stop();
});

async function createGame(fen) {
  const response = fen === undefined
    ? await app.request("/api/games", { method: "POST" })
    : await postJson(app, "/api/games", { fen });
  expect(response.status).toBe(201);
  const game = await response.json();
  expect(response.headers.get("Location")).toBe(`/api/games/${game.id}`);
  return game;
}

test("creates separate games from the default and custom FEN and retrieves their serialized state", async () => {
  const initial = await createGame();
  const custom = await createGame(CUSTOM_FEN);
  expect(initial.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(custom.id).not.toBe(initial.id);
  expect(initial).toMatchObject({ fen: START_FEN, enPassantSquare: null, status: "ongoing", lastMove: null });
  expect(custom).toMatchObject({ fen: CUSTOM_FEN, enPassantSquare: "e3", sideToMove: "black", lastMove: null });

  const response = await app.request(`/api/games/${custom.id}`);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(custom);
  expect((await app.request("/api/games/missing")).status).toBe(404);
});

test("rejects malformed, non-object, invalid-FEN, and finished-game creation requests", async () => {
  const malformed = await app.request("/api/games", { method: "POST", body: "{" });
  expect(malformed.status).toBe(400);
  for (const body of [null, [], { fen: 42 }, { fen: "bad fen" }, { fen: "8/8/8/8/8/8/8/8 w - - 0 1" }]) {
    expect((await postJson(app, "/api/games", body)).status).toBe(400);
  }
  for (const fen of [
    "7k/6Q1/6K1/8/8/8/8/8 b - - 0 1",
    "7k/5Q2/6K1/8/8/8/8/8 b - - 0 1",
    "7k/8/6K1/8/8/8/8/8 b - - 0 1",
  ]) {
    expect((await postJson(app, "/api/games", { fen })).status).toBe(409);
  }
});

test("lists legal moves only for the selected square and rejects bad squares and IDs", async () => {
  const game = await createGame();
  const path = `/api/games/${game.id}/legal-moves`;
  const response = await app.request(`${path}?from=g1`);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual([
    { from: "g1", to: "f3", promotion: null },
    { from: "g1", to: "h3", promotion: null },
  ]);
  expect((await app.request(path)).status).toBe(400);
  expect((await app.request(`${path}?from=i9`)).status).toBe(400);
  expect((await app.request("/api/games/missing/legal-moves?from=g1")).status).toBe(404);
});

test("rejects invalid and illegal moves without changing the game, then stores a legal move", async () => {
  const initial = await createGame();
  const path = `/api/games/${initial.id}`;
  for (const body of [[], { from: "e2" }, { ...WHITE_MOVE, promotion: "qq" }, { from: "e2", to: "e5" }]) {
    const response = await postJson(app, `${path}/moves`, body);
    expect(response.status).toBe(400);
    expect(await response.json()).toHaveProperty("error");
  }
  expect(await (await app.request(path)).json()).toEqual(initial);
  expect((await postJson(app, "/api/games/missing/moves", WHITE_MOVE)).status).toBe(404);

  const response = await postJson(app, `${path}/moves`, WHITE_MOVE);
  expect(response.status).toBe(200);
  const moved = await response.json();
  expect(moved).toMatchObject({
    id: initial.id,
    fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1",
    sideToMove: "black",
    status: "ongoing",
    lastMove: { ...WHITE_MOVE, promotion: null, inCheck: false },
  });
  expect(await (await app.request(path)).json()).toEqual(moved);
});

test("applies legal engine moves with default and explicit depth and rejects invalid input", async () => {
  const initial = await createGame(CUSTOM_FEN);
  const path = `/api/games/${initial.id}`;
  for (const body of [null, { depth: "3" }, { depth: 0 }, { depth: 7 }, { depth: 2.5 }]) {
    expect((await postJson(app, `${path}/engine-move`, body)).status).toBe(400);
  }
  expect((await postJson(app, "/api/games/missing/engine-move", {})).status).toBe(404);
  expect(await (await app.request(path)).json()).toEqual(initial);

  const first = await app.request(`${path}/engine-move`, { method: "POST" });
  expect(first.status).toBe(200);
  const blackMove = await first.json();
  expect(blackMove).toMatchObject({ sideToMove: "white", lastMove: { from: "f7", inCheck: false } });
  expect(blackMove.fen).not.toBe(initial.fen);

  const second = await postJson(app, `${path}/engine-move`, { depth: 6 });
  expect(second.status).toBe(200);
  const whiteMove = await second.json();
  expect(whiteMove.sideToMove).toBe("black");
  expect(whiteMove.fen).not.toBe(blackMove.fen);
  expect(await (await app.request(path)).json()).toEqual(whiteMove);
});

test("serializes checkmate and disallows further moves in a finished game", async () => {
  const game = await createGame(BEFORE_MATE_FEN);
  const path = `/api/games/${game.id}`;
  const response = await postJson(app, `${path}/moves`, { from: "g6", to: "g7" });
  expect(response.status).toBe(200);
  const finished = await response.json();
  expect(finished).toMatchObject({
    status: "checkmate",
    lastMove: { from: "g6", to: "g7", promotion: null, inCheck: true },
  });

  const legalMoves = await app.request(`${path}/legal-moves?from=h8`);
  expect(legalMoves.status).toBe(200);
  expect(await legalMoves.json()).toEqual([]);
  expect((await postJson(app, `${path}/moves`, { from: "h8", to: "h7" })).status).toBe(409);
  expect((await postJson(app, `${path}/engine-move`, {})).status).toBe(409);
  expect(await (await app.request(path)).json()).toEqual(finished);
});

test("player and engine moves share a per-game guard that releases after failures", async () => {
  const { createGame, applyMove, applyEngineMove } = gameModel;
  const [game, other] = await Promise.all([createGame(), createGame()]);
  const playerMove = applyMove(game.id, WHITE_MOVE);
  const overlap = applyEngineMove(game.id, 1);
  const otherMove = applyMove(other.id, WHITE_MOVE);
  await assert.rejects(overlap, GameBusyError);
  await Promise.all([playerMove, otherMove]);
  expect(game.lastMove).toMatchObject(WHITE_MOVE);
  expect(other.lastMove).toMatchObject(WHITE_MOVE);

  const engineMove = applyEngineMove(game.id, 1);
  await assert.rejects(applyMove(game.id, { from: "e7", to: "e5" }), GameBusyError);
  await engineMove;
  await assert.rejects(applyEngineMove(game.id, 7), InvalidInputError);
  await assert.rejects(applyMove(game.id, { from: "a1", to: "a6" }), IllegalMoveError);
  expect(await applyEngineMove(game.id, 1)).toBe(game);
});

test("keeps the existing stateless move endpoints working with valid and invalid input", async () => {
  const moves = await app.request("/api/moves?from=g1");
  expect(moves.status).toBe(200);
  expect((await moves.json()).map(move => move.to)).toEqual(["f3", "h3"]);
  expect((await app.request("/api/moves?from=i9")).status).toBe(400);

  const moved = await app.request("/api/move?from=e2&to=e4");
  expect(moved.status).toBe(200);
  expect(await moved.json()).toMatchObject({ legal: true, board: { sideToMove: "black" } });
  const illegal = await app.request("/api/move?from=e2&to=e5");
  expect(illegal.status).toBe(200);
  expect(await illegal.json()).toEqual({ legal: false });
  expect((await app.request("/api/move?from=e2")).status).toBe(400);

  const fen = encodeURIComponent(CUSTOM_FEN);
  const engine = await app.request(`/api/engine-move?depth=6&fen=${fen}`);
  expect(engine.status).toBe(200);
  expect(await engine.json()).toMatchObject({ move: { from: "f7" }, board: { sideToMove: "white" } });
  expect((await app.request("/api/engine-move?depth=7")).status).toBe(400);
});
