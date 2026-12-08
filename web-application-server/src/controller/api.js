import { Hono } from "hono";
import Board from "../board.js";
import { InvalidInputError } from "../errors.js";
import { START_FEN } from "../fen.js";
import { engineMove, legalMoves, validateMove } from "../model/move-generator.js";
import { serializeBoard, serializePiece, serializePieces } from "../server-view/serialize.js";

const api = new Hono();

function readBoard(request) {
  const fen = request.query("fen") ?? START_FEN;
  return Board.parse(fen);
}

api.get("/board", (context) => {
  const board = readBoard(context.req);
  return context.json(serializeBoard(board));
});

api.get("/board/square", (context) => {
  const square = context.req.query("square");
  if (square === undefined) {
    return context.json({ error: "Missing required query parameter: square" }, 400);
  }
  if (!/^[a-h][1-8]$/.test(square)) {
    return context.json({ error: "Invalid square: expected a square from a1 to h8" }, 400);
  }

  const board = readBoard(context.req);
  const piece = board.pieceAt(square);
  return context.json(piece === null ? null : serializePiece(square, piece));
});

api.get("/board/pieces", (context) => {
  const color = context.req.query("color");
  if (color !== undefined && color !== "white" && color !== "black") {
    return context.json({ error: "Invalid color: expected white or black" }, 400);
  }

  const board = readBoard(context.req);
  let pieces = board.pieces;
  if (color !== undefined) {
    pieces = pieces.filter(([, piece]) => piece.color === color);
  }
  return context.json(serializePieces(pieces));
});

api.get("/moves", async (context) => {
  const fen = context.req.query("fen") ?? START_FEN;
  const from = context.req.query("from");
  const moves = await legalMoves(fen, from);
  return context.json(moves);
});

api.get("/move", async (context) => {
  const fen = context.req.query("fen") ?? START_FEN;
  const from = context.req.query("from");
  const to = context.req.query("to");
  const promotion = context.req.query("promotion");
  const position = await validateMove(fen, { from, to, promotion });

  if (position === null) {
    return context.json({ legal: false });
  }

  const board = Board.parse(position.fen);
  return context.json({
    legal: true,
    board: serializeBoard(board),
    inCheck: position.inCheck,
    status: position.status,
  });
});

api.get("/engine-move", async (context) => {
  const fen = context.req.query("fen") ?? START_FEN;
  const depthParam = context.req.query("depth");
  if (depthParam !== undefined && !/^[1-3]$/.test(depthParam)) {
    throw new InvalidInputError("Invalid depth: expected an integer from 1 to 3");
  }
  const depth = depthParam === undefined ? undefined : Number(depthParam);
  const { move, position } = await engineMove(fen, depth);
  const board = Board.parse(position.fen);

  return context.json({
    move,
    board: serializeBoard(board),
    inCheck: position.inCheck,
    status: position.status,
  });
});

export default api;
