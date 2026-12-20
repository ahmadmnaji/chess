import { Hono } from "hono";
import { InvalidInputError } from "../errors.js";
import { applyEngineMove, applyMove, createGame, getGame, getLegalMoves } from "../model/games.js";
import { serializeGame } from "../server-view/serialize.js";

const games = new Hono();

// INCIPIT Task 3.1
async function readJsonObject(request, optional = false) {
  const text = await request.text();
  if (optional && text === "") {
    return {};
  }

  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw new InvalidInputError("Expected a JSON object in the request body");
  }
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new InvalidInputError("Expected a JSON object in the request body");
  }
  return body;
}

function requireSquare(square, field) {
  if (typeof square !== "string" || !/^[a-h][1-8]$/.test(square)) {
    throw new InvalidInputError(`Invalid ${field}: expected a square from a1 to h8`);
  }
}

games.post("/", async (context) => {
  const { fen } = await readJsonObject(context.req, true);
  if (fen !== undefined && typeof fen !== "string") {
    throw new InvalidInputError("Invalid FEN: expected a string");
  }

  const game = await createGame(fen);
  return context.json(serializeGame(game), 201, { Location: `/api/games/${game.id}` });
});

games.get("/:id", (context) => {
  const game = getGame(context.req.param("id"));
  return context.json(serializeGame(game));
});

games.get("/:id/legal-moves", async (context) => {
  const from = context.req.query("from");
  requireSquare(from, "from");
  const moves = await getLegalMoves(context.req.param("id"), from);
  return context.json(moves);
});

games.post("/:id/moves", async (context) => {
  const { from, to, promotion } = await readJsonObject(context.req);
  requireSquare(from, "from");
  requireSquare(to, "to");
  if (promotion !== undefined && (typeof promotion !== "string" || !/^[nbrq]$/.test(promotion))) {
    throw new InvalidInputError("Invalid promotion: expected n, b, r or q");
  }

  const game = await applyMove(context.req.param("id"), { from, to, promotion });
  return context.json(serializeGame(game));
});

games.post("/:id/engine-move", async (context) => {
  const { depth } = await readJsonObject(context.req, true);
  if (depth !== undefined && (!Number.isInteger(depth) || depth < 1 || depth > 6)) {
    throw new InvalidInputError("Invalid depth: expected an integer from 1 to 6");
  }

  const game = await applyEngineMove(context.req.param("id"), depth);
  return context.json(serializeGame(game));
});
// FINIS Task 3.1

export default games;
