export function serializePiece(square, piece) {
  const { letter, color, name } = piece;
  return { letter, color, name, square };
}

export function serializePieces(pieces) {
  return pieces.map(([square, piece]) => serializePiece(square, piece));
}

export function serializeBoard(board) {
  return {
    fen: board.toFen(),
    sideToMove: board.sideToMove,
    castlingRights: board.castlingRights,
    enPassantSquare: board.enPassantSquare,
    halfmoveClock: board.halfmoveClock,
    fullmoveNumber: board.fullmoveNumber,
    startPosition: board.isStartPosition(),
    pieces: serializePieces(board.pieces),
    printed: board.toString().split("\n"),
  };
}

export function serializeError(error) {
  return { error: error.message };
}

export function serializeFenError(error) {
  const { fen, at, length, expected, found } = error;
  return { error: error.message, fen, at, length, expected, found };
}
