import { FenError } from "./errors.js";
import Piece from "./piece.js";

export const FILES = "abcdefgh";
export const START_PLACEMENT = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";
export const START_FEN = `${START_PLACEMENT} w KQkq - 0 1`;

const PIECE_LETTERS = "PNBRQKpnbrqk";
const EMPTY_COUNTS = "12345678";
const CASTLING_FLAGS = [
  ["K", "white", "kingside"],
  ["Q", "white", "queenside"],
  ["k", "black", "kingside"],
  ["q", "black", "queenside"],
];

function invalidFen(fen, at, expected, length = at < fen.length ? 1 : 0) {
  const found = length === 0 ? null : fen.slice(at, at + length);
  throw new FenError(fen, { at, length, expected, found });
}

function readRank(fen, rank, start, occupiedSquares) {
  let at = start;
  let fileIndex = 0;
  let previousWasDigit = false;

  while (fileIndex < FILES.length) {
    const symbol = fen[at];
    if (symbol && EMPTY_COUNTS.includes(symbol)) {
      if (previousWasDigit) {
        invalidFen(fen, at, "a piece after an empty-square count");
      }
      fileIndex += Number(symbol);
      if (fileIndex > FILES.length) {
        invalidFen(fen, at, "at most eight squares in this rank");
      }
      previousWasDigit = true;
    } else if (symbol && PIECE_LETTERS.includes(symbol)) {
      const square = FILES[fileIndex] + rank;
      occupiedSquares.push([square, new Piece(symbol)]);
      fileIndex += 1;
      previousWasDigit = false;
    } else {
      invalidFen(fen, at, "a piece letter or a digit (1-8)");
    }
    at += 1;
  }

  return at;
}

export function readFen(fen) {
  if (typeof fen !== "string") {
    throw new TypeError("FEN must be a string");
  }

  let at = 0;

  function consume(expected) {
    if (fen[at] !== expected) {
      invalidFen(fen, at, expected === " " ? "a space" : `'${expected}'`);
    }
    at += 1;
  }

  function readCounter(minimum) {
    const start = at;
    while (/[0-9]/.test(fen[at] ?? "")) {
      at += 1;
    }
    const expected = `an integer from ${minimum} to ${Number.MAX_SAFE_INTEGER}`;
    if (at === start) invalidFen(fen, start, expected);

    const value = Number(fen.slice(start, at));
    if (!Number.isSafeInteger(value) || value < minimum) {
      invalidFen(fen, start, expected, at - start);
    }
    return value;
  }

  const occupiedSquares = [];
  for (let rank = 8; rank >= 1; rank -= 1) {
    at = readRank(fen, rank, at, occupiedSquares);
    consume(rank === 1 ? " " : "/");
  }

  const turn = fen[at];
  if (turn !== "w" && turn !== "b") invalidFen(fen, at, "'w' or 'b'");
  const sideToMove = turn === "w" ? "white" : "black";
  at += 1;
  consume(" ");

  const castlingRights = {
    white: { kingside: false, queenside: false },
    black: { kingside: false, queenside: false },
  };
  if (fen[at] === "-") {
    at += 1;
  } else {
    const start = at;
    for (const [flag, color, side] of CASTLING_FLAGS) {
      if (fen[at] === flag) {
        castlingRights[color][side] = true;
        at += 1;
      }
    }
    if (at === start || (at < fen.length && fen[at] !== " ")) {
      invalidFen(fen, at, "castling rights in KQkq order or '-'");
    }
  }
  consume(" ");

  let enPassantSquare = "-";
  if (fen[at] === "-") {
    at += 1;
  } else {
    const file = fen[at];
    if (!file || !FILES.includes(file)) invalidFen(fen, at, "a file from a to h or '-'");
    at += 1;
    const rank = fen[at];
    if (!rank || !EMPTY_COUNTS.includes(rank)) invalidFen(fen, at, "a rank from 1 to 8");
    enPassantSquare = file + rank;
    at += 1;
  }
  consume(" ");

  const halfmoveClock = readCounter(0);
  consume(" ");
  const fullmoveNumber = readCounter(1);
  if (at !== fen.length) invalidFen(fen, at, "the end of the FEN");

  return {
    occupiedSquares, sideToMove, castlingRights, enPassantSquare,
    halfmoveClock, fullmoveNumber,
  };
}

export function writeCastlingRights(castlingRights) {
  let flags = "";
  for (const [flag, color, side] of CASTLING_FLAGS) {
    if (castlingRights[color][side]) flags += flag;
  }
  return flags || "-";
}
