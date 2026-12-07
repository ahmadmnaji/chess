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
    this.#color = letter === letter.toUpperCase() ? "white" : "black";
  }

  get letter() {
    return this.#letter;
  }

  get color() {
    return this.#color;
  }

  get name() {
    return NAMES[this.#letter.toLowerCase()];
  }
}

export default Piece;
