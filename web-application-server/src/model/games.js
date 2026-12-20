import Board from "../board.js";
import { GameBusyError, GameNotFoundError, GameOverError, IllegalMoveError } from "../errors.js";
import { START_FEN } from "../fen.js";
import { engineMove, getPosition, legalMoves, validateMove } from "./move-generator.js";

// INCIPIT Task 1
const games = new Map();
const busyGameIds = new Set();

export async function createGame(fen = START_FEN) {
  const { status } = await getPosition(fen);
  if (status !== "ongoing") {
    throw new GameOverError(`The starting position is already finished (${status})`);
  }

  const id = crypto.randomUUID();
  const game = { id, board: Board.parse(fen), status, lastMove: null };
  games.set(id, game);
  return game;
}

export function getGame(id) {
  const game = games.get(id);
  if (game === undefined) {
    throw new GameNotFoundError(`Game "${id}" was not found`);
  }
  return game;
}

async function withMoveGuard(id, apply) {
  const game = getGame(id);
  if (game.status !== "ongoing") {
    throw new GameOverError(`Game "${id}" is over (${game.status})`);
  }
  if (busyGameIds.has(id)) {
    throw new GameBusyError(`A move is already being applied to game "${id}"`);
  }

  busyGameIds.add(id);
  try {
    return await apply(game);
  } finally {
    busyGameIds.delete(id);
  }
}

function updateGameAfterMove(game, { from, to, promotion = null }, position) {
  game.board = Board.parse(position.fen);
  game.status = position.status;
  game.lastMove = { from, to, promotion, inCheck: position.inCheck };
  return game;
}

export async function getLegalMoves(id, from) {
  const game = getGame(id);
  if (game.status !== "ongoing") {
    return [];
  }
  return legalMoves(game.board.toFen(), from);
}

export function applyMove(id, move) {
  return withMoveGuard(id, async (game) => {
    const position = await validateMove(game.board.toFen(), move);
    if (position === null) {
      throw new IllegalMoveError("The move is illegal");
    }
    return updateGameAfterMove(game, move, position);
  });
}

export function applyEngineMove(id, depth = 3) {
  return withMoveGuard(id, async (game) => {
    const { move, position } = await engineMove(game.board.toFen(), depth);
    return updateGameAfterMove(game, move, position);
  });
}
// FINIS Task 1
