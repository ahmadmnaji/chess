import Piece from "./piece.js";

const FILES = "abcdefgh";

function readRank(text, rank) {
  const occupiedSquares = [];
  let fileIndex = 0;

  for (const symbol of text) {
    if ("12345678".includes(symbol)) {
      const emptySquareCount = Number(symbol);
      fileIndex += emptySquareCount;
    } else {
      const file = FILES[fileIndex];
      const square = file + rank;
      const piece = new Piece(symbol);
      const entry = [square, piece];
      occupiedSquares.push(entry);
      fileIndex += 1;
    }
  }

  return occupiedSquares;
}

export default class Board {
  #squares;

  constructor(occupiedSquares = []) {
    this.#squares = new Map(occupiedSquares);
  }

  pieceAt(square) {
    const piece = this.#squares.get(square);
    return piece ?? null;
  }
}
