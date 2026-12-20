import Board from "../board.js";
import { GameNotFoundError, GameOverError, IllegalMoveError } from "../errors.js";
import { validateMove } from "./move-generator.js";

// INCIPIT Task 1
const games = new Map();

export async function applyMove(id, move) {
  const game = games.get(id);
  if (game === undefined) {
    throw new GameNotFoundError(`Game "${id}" was not found`);
  }
  if (game.status !== "ongoing") {
    throw new GameOverError(`Game "${id}" is over (${game.status})`);
  }

  const position = await validateMove(game.board.toFen(), move);
  if (position === null) {
    throw new IllegalMoveError("The move is illegal");
  }

  const { from, to, promotion = null } = move;
  game.board = Board.parse(position.fen);
  game.status = position.status;
  game.lastMove = { from, to, promotion, inCheck: position.inCheck };
  return game;
}
// FINIS Task 1
