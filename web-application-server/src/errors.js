class FenError extends Error {
  constructor(fen, { at, length = 1, expected, found }) {
    const foundDescription =
      found === undefined || found === null ? "the end of the FEN" : `${found}`;
    const name = "FenError";

    super(
      `Invalid FEN: expected ${expected} at index ${at}, but found "${foundDescription}" in "${fen}"`,
    );

    this.name = name;
    this.fen = fen;
    this.at = at;
    this.length = length;
    this.expected = expected;
    this.found = found;
  }
}

export { FenError };