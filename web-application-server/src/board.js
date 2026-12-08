import { FILES, START_PLACEMENT, readFen, writeCastlingRights } from "./fen.js";

const SYMBOLS = {
  K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
};

export default class Board {
  #squares;

  constructor(occupiedSquares = [], {
    sideToMove = "white",
    castlingRights = {
      white: { kingside: false, queenside: false },
      black: { kingside: false, queenside: false },
    },
    enPassantSquare = "-",
    halfmoveClock = 0,
    fullmoveNumber = 1,
  } = {}) {
    this.#squares = new Map(occupiedSquares);
    this.sideToMove = sideToMove;
    this.castlingRights = castlingRights;
    this.enPassantSquare = enPassantSquare;
    this.halfmoveClock = halfmoveClock;
    this.fullmoveNumber = fullmoveNumber;
  }

  static parse(fen) {
    const { occupiedSquares, ...position } = readFen(fen);
    return new Board(occupiedSquares, position);
  }

  pieceAt(square) {
    const piece = this.#squares.get(square);
    return piece ?? null;
  }

  get pieces() {
    const occupiedSquares = [];
    for (let rank = 8; rank >= 1; rank -= 1) {
      for (const file of FILES) {
        const square = file + rank;
        const piece = this.pieceAt(square);
        if (piece !== null) occupiedSquares.push([square, piece]);
      }
    }
    return occupiedSquares;
  }

  #piecePlacement() {
    const ranks = [];
    for (let rank = 8; rank >= 1; rank -= 1) {
      let row = "";
      let emptySquares = 0;
      for (const file of FILES) {
        const piece = this.pieceAt(file + rank);
        if (piece === null) {
          emptySquares += 1;
        } else {
          if (emptySquares > 0) row += emptySquares;
          row += piece.letter;
          emptySquares = 0;
        }
      }
      if (emptySquares > 0) row += emptySquares;
      ranks.push(row);
    }
    return ranks.join("/");
  }

  isStartPosition() {
    return this.sideToMove === "white" && this.#piecePlacement() === START_PLACEMENT;
  }

  toFen() {
    return [
      this.#piecePlacement(),
      this.sideToMove === "white" ? "w" : "b",
      writeCastlingRights(this.castlingRights),
      this.enPassantSquare,
      this.halfmoveClock,
      this.fullmoveNumber,
    ].join(" ");
  }

  toString() {
    const rows = [];
    for (let rank = 8; rank >= 1; rank -= 1) {
      const row = [rank];
      for (const file of FILES) {
        const piece = this.pieceAt(file + rank);
        row.push(piece === null ? "·" : SYMBOLS[piece.letter]);
      }
      rows.push(row.join(" "));
    }
    rows.push("  a b c d e f g h");
    return rows.join("\n");
  }
}
