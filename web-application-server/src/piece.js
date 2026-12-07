export const NAMES = {
  k: "king",
  q: "queen",
  r: "rook",
  b: "bishop",
  n: "knight",
  p: "pawn",
};

class Piece {
  #letter;
  #color;

  constructor(letter) {
    this.#letter = letter;
    const isUppercase = letter === letter.toUpperCase();
    this.#color = isUppercase ? "white" : "black";
  }

  get letter() {
    return this.#letter;
  }

  get color() {
    return this.#color;
  }

  get name() {
    const lowercaseLetter = this.#letter.toLowerCase();
    return NAMES[lowercaseLetter];
  }
}

export default Piece;
