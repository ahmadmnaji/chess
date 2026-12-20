class FenError extends Error {
  constructor(fen, { at, length = 1, expected, found }) {
    const foundDescription = found ?? "the end of the FEN";
    const message = `Invalid FEN: expected ${expected} at index ${at}, but found "${foundDescription}" in "${fen}"`;
    super(message);

    this.name = "FenError";
    this.fen = fen;
    this.at = at;
    this.length = length;
    this.expected = expected;
    this.found = found;
  }
}

class InvalidInputError extends Error {
  name = "InvalidInputError";
}

class GameBusyError extends Error {
  name = "GameBusyError";
}

class GameNotFoundError extends Error {
  name = "GameNotFoundError";
}

class GameOverError extends Error {
  name = "GameOverError";
}

class IllegalMoveError extends Error {
  name = "IllegalMoveError";
}

class ServiceUnavailableError extends Error {
  name = "ServiceUnavailableError";
}

export {
  FenError,
  GameBusyError,
  GameNotFoundError,
  GameOverError,
  IllegalMoveError,
  InvalidInputError,
  ServiceUnavailableError,
};
