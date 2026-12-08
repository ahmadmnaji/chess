import { Hono } from "hono";
import Board, { START_FEN } from "../board.js";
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

export default api;
