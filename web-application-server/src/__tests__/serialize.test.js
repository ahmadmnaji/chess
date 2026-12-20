import { expect, test } from "bun:test";
import Board from "../board.js";
import { START_FEN } from "../fen.js";
import { serializeBoard, serializeGame } from "../server-view/serialize.js";

const GAME_ID = "b3dd66ff-a2b7-4d2e-9cd3-eed1ae6f7341";

test("serializes a new game with a flat board and no last move", () => {
  const board = Board.parse(START_FEN);
  const game = { id: GAME_ID, board, status: "ongoing", lastMove: null };

  expect(serializeGame(game)).toEqual({
    id: GAME_ID,
    ...serializeBoard(board),
    enPassantSquare: null,
    status: "ongoing",
    lastMove: null,
  });
  expect(serializeBoard(board).enPassantSquare).toBe("-");
});

test("serializes the updated board and last move, including inCheck", () => {
  const board = Board.parse("rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1");
  const game = {
    id: GAME_ID,
    board,
    status: "ongoing",
    lastMove: { from: "e2", to: "e4", promotion: null, inCheck: false },
  };

  expect(serializeGame(game)).toEqual({
    id: GAME_ID,
    ...serializeBoard(board),
    enPassantSquare: null,
    status: "ongoing",
    lastMove: { from: "e2", to: "e4", promotion: null, inCheck: false },
  });
});
