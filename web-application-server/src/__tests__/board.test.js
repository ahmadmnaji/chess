import { expect, test } from "bun:test";
import Board from "../board.js";
import { START_FEN } from "../fen.js";
import { FenError } from "../errors.js";
import Piece from "../piece.js";

const EMPTY_PLACEMENT = "8/8/8/8/8/8/8/8";
const E4_FEN = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1";

test("reads and round-trips all six FEN fields", () => {
  const board = Board.parse(E4_FEN);
  expect(board.sideToMove).toBe("black");
  expect(board.castlingRights).toEqual({
    white: { kingside: true, queenside: true },
    black: { kingside: true, queenside: true },
  });
  expect(board.enPassantSquare).toBe("e3");
  expect(board.halfmoveClock).toBe(0);
  expect(board.fullmoveNumber).toBe(1);
  expect(board.pieceAt("e4")).toMatchObject({ letter: "P", color: "white", name: "pawn" });
  expect(board.pieceAt("e5")).toBeNull();
  expect(board.toFen()).toBe(E4_FEN);
});

test("lists occupied squares in rank order even when constructed out of order", () => {
  const whiteKing = new Piece("K");
  const blackKing = new Piece("k");
  const blackRook = new Piece("r");
  const board = new Board([["e1", whiteKing], ["e8", blackKing], ["a8", blackRook]]);

  expect(board.pieces).toEqual([["a8", blackRook], ["e8", blackKing], ["e1", whiteKing]]);
  board.pieces[0][0] = "h1";
  expect(board.pieceAt("a8")).toBe(blackRook);
  expect(board.toFen()).toBe("r3k3/8/8/8/8/8/8/4K3 w - - 0 1");
});

test("prints Unicode pieces, empty squares and coordinates", () => {
  expect(Board.parse(START_FEN).toString().split("\n")).toEqual([
    "8 ♜ ♞ ♝ ♛ ♚ ♝ ♞ ♜",
    "7 ♟ ♟ ♟ ♟ ♟ ♟ ♟ ♟",
    "6 · · · · · · · ·",
    "5 · · · · · · · ·",
    "4 · · · · · · · ·",
    "3 · · · · · · · ·",
    "2 ♙ ♙ ♙ ♙ ♙ ♙ ♙ ♙",
    "1 ♖ ♘ ♗ ♕ ♔ ♗ ♘ ♖",
    "  a b c d e f g h",
  ]);
});

test("start position depends on placement and side to move", () => {
  const [placement] = START_FEN.split(" ");
  expect(Board.parse(START_FEN).isStartPosition()).toBe(true);
  expect(Board.parse(`${placement} w - - 12 23`).isStartPosition()).toBe(true);
  expect(Board.parse(`${placement} b KQkq - 0 1`).isStartPosition()).toBe(false);
  expect(Board.parse(E4_FEN.replace(" b ", " w ")).isStartPosition()).toBe(false);
});

test("all castling combinations round-trip and en passant checks syntax only", () => {
  for (const flags of "- K Q k q KQ Kk Kq Qk Qq kq KQk KQq Kkq Qkq KQkq".split(" ")) {
    const fen = `${EMPTY_PLACEMENT} w ${flags} a1 12 34`;
    const board = Board.parse(fen);
    expect(board.castlingRights).toEqual({
      white: { kingside: flags.includes("K"), queenside: flags.includes("Q") },
      black: { kingside: flags.includes("k"), queenside: flags.includes("q") },
    });
    expect(board.pieces).toEqual([]);
    expect(board.enPassantSquare).toBe("a1");
    expect(board.halfmoveClock).toBe(12);
    expect(board.fullmoveNumber).toBe(34);
    expect(board.toFen()).toBe(fen);
  }
});

test("preserves safe integer counters and emits them without leading zeros", () => {
  const max = Number.MAX_SAFE_INTEGER;
  expect(Board.parse(`${EMPTY_PLACEMENT} w - - ${max} ${max}`).fullmoveNumber).toBe(max);
  expect(Board.parse(`${EMPTY_PLACEMENT} w - - 00 01`).toFen())
    .toBe(`${EMPTY_PLACEMENT} w - - 0 1`);
});

// The marker identifies the first offending character or the end of input.
for (const marked of [
  "|",
  "|9/8/8/8/8/8/8/8 w - - 0 1",
  "4|X3/8/8/8/8/8/8/8 w - - 0 1",
  "4|4/8/8/8/8/8/8/8 w - - 0 1",
  "P|8/8/8/8/8/8/8/8 w - - 0 1",
  "7|/8/8/8/8/8/8/8 w - - 0 1",
  "7p|p/8/8/8/8/8/8/8 w - - 0 1",
  "8/8/8/8/8/8/8| w - - 0 1",
  `${EMPTY_PLACEMENT}|/8 w - - 0 1`,
  `${EMPTY_PLACEMENT} |x - - 0 1`,
  `${EMPTY_PLACEMENT} | w - - 0 1`,
  `${EMPTY_PLACEMENT} w | - 0 1`,
  `${EMPTY_PLACEMENT} w K|K - 0 1`,
  `${EMPTY_PLACEMENT} w q|Q - 0 1`,
  `${EMPTY_PLACEMENT} w -|K - 0 1`,
  `${EMPTY_PLACEMENT} w - |i3 0 1`,
  `${EMPTY_PLACEMENT} w - e|9 0 1`,
  `${EMPTY_PLACEMENT} w - e|`,
  `${EMPTY_PLACEMENT} w - - |-1 1`,
  `${EMPTY_PLACEMENT} w - - 1|.5 1`,
  `${EMPTY_PLACEMENT} w - - 0 |0`,
  `${EMPTY_PLACEMENT} w - - 0 |`,
  `${EMPTY_PLACEMENT} w - - 0 1| 2`,
  `${EMPTY_PLACEMENT} w - - 0 1|\n`,
]) {
  test(`reports the FEN error at the marker: ${JSON.stringify(marked)}`, () => {
    const at = marked.indexOf("|");
    const fen = marked.replace("|", "");
    const found = fen[at] ?? null;
    expect(() => Board.parse(fen)).toThrow(FenError);
    try {
      Board.parse(fen);
    } catch (error) {
      expect(error).toMatchObject({ fen, at, found, length: found === null ? 0 : 1 });
      expect(error.expected).not.toBeEmpty();
    }
  });
}

test("reports the whole counter token when it exceeds safe integer precision", () => {
  const counter = "9007199254740992";
  const prefix = `${EMPTY_PLACEMENT} w - - `;
  const fen = `${prefix}${counter} 1`;
  try {
    Board.parse(fen);
    throw new Error("Expected an unsafe counter to be rejected");
  } catch (error) {
    expect(error).toBeInstanceOf(FenError);
    expect(error).toMatchObject({ fen, at: prefix.length, found: counter, length: counter.length });
  }
});
