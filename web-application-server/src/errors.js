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

class GameOverError extends Error {
  name = "GameOverError";
}

class ServiceUnavailableError extends Error {
  name = "ServiceUnavailableError";
}

export { FenError, InvalidInputError, GameOverError, ServiceUnavailableError };
