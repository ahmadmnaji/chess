import { expect, test } from "bun:test";
import { app } from "../app.js";
import { START_FEN } from "../board.js";

const CUSTOM_FEN = "8/5k2/8/8/4P3/8/8/4K3 b - e3 0 10";
const WHITE_PAWN = { letter: "P", color: "white", name: "pawn", square: "e4" };
const WHITE_KING = { letter: "K", color: "white", name: "king", square: "e1" };
const BLACK_KING = { letter: "k", color: "black", name: "king", square: "f7" };

function request(path = "", query = {}) {
  return app.request(`/api/board${path}?${new URLSearchParams(query)}`);
}

test("board route defaults to the start position and serializes custom positions", async () => {
  const start = await request();
  expect(start.status).toBe(200);
  expect(await start.json()).toMatchObject({ fen: START_FEN, startPosition: true });

  const custom = await request("", { fen: CUSTOM_FEN });
  expect(custom.status).toBe(200);
  expect(custom.headers.get("content-type")).toContain("application/json");
  const body = await custom.json();
  expect(body).toMatchObject({
    fen: CUSTOM_FEN,
    sideToMove: "black",
    castlingRights: {
      white: { kingside: false, queenside: false },
      black: { kingside: false, queenside: false },
    },
    enPassantSquare: "e3",
    halfmoveClock: 0,
    fullmoveNumber: 10,
    startPosition: false,
    pieces: [BLACK_KING, WHITE_PAWN, WHITE_KING],
  });
  expect(body.printed).toHaveLength(9);
  expect(body.printed[1]).toBe("7 · · · · · ♚ · ·");
  expect(body.printed[8]).toBe("  a b c d e f g h");
});

test("square route returns the piece or JSON null", async () => {
  const defaultSquare = await request("/square", { square: "e1" });
  expect(defaultSquare.status).toBe(200);
  expect(await defaultSquare.json()).toEqual(WHITE_KING);

  const occupied = await request("/square", { square: "e4", fen: CUSTOM_FEN });
  expect(occupied.status).toBe(200);
  expect(await occupied.json()).toEqual(WHITE_PAWN);

  const empty = await request("/square", { square: "e4" });
  expect(empty.status).toBe(200);
  expect(await empty.json()).toBeNull();
});

test("pieces route defaults to all pieces and filters by either color", async () => {
  const start = await request("/pieces");
  expect(start.status).toBe(200);
  expect(await start.json()).toHaveLength(32);

  for (const [color, expected] of [["white", [WHITE_PAWN, WHITE_KING]], ["black", [BLACK_KING]]]) {
    const response = await request("/pieces", { fen: CUSTOM_FEN, color });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(expected);
  }
});

test("rejects malformed or explicitly empty FEN on every route", async () => {
  for (const [path, query] of [["", {}], ["/square", { square: "e1" }], ["/pieces", {}]]) {
    for (const fen of ["", "8/8/9/8/8/8/8/8 w - - 0 1"]) {
      const response = await request(path, { ...query, fen });
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        error: expect.stringContaining("Invalid FEN"),
        fen,
        at: fen === "" ? 0 : 4,
        length: fen === "" ? 0 : 1,
        found: fen === "" ? null : "9",
        expected: "a piece letter or a digit (1-8)",
      });
    }
  }
});

test("rejects missing and malformed squares and unknown colors", async () => {
  const missing = await request("/square");
  expect(missing.status).toBe(400);
  expect(await missing.json()).toEqual({ error: expect.stringContaining("Missing") });

  for (const square of ["", "i1", "a0", "E4", "e4\n"]) {
    const response = await request("/square", { square });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: expect.stringContaining("Invalid square") });
  }
  for (const color of ["", "blue", "White"]) {
    const response = await request("/pieces", { color });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: expect.stringContaining("Invalid color") });
  }
});
