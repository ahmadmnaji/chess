import { Hono } from "hono";
import api from "./controller/api.js";
import games from "./controller/games.js";
import {
  FenError,
  GameBusyError,
  GameNotFoundError,
  GameOverError,
  IllegalMoveError,
  InvalidInputError,
  ServiceUnavailableError,
} from "./errors.js";
import { serializeError, serializeFenError } from "./server-view/serialize.js";

export const app = new Hono();

app.route("/api", api);
app.route("/api/games", games);

app.onError((error) => {
  if (error instanceof FenError) {
    const body = serializeFenError(error);
    return Response.json(body, { status: 400 });
  }
  if (error instanceof InvalidInputError || error instanceof IllegalMoveError) {
    return Response.json(serializeError(error), { status: 400 });
  }
  if (error instanceof GameNotFoundError) {
    return Response.json(serializeError(error), { status: 404 });
  }
  if (error instanceof GameOverError || error instanceof GameBusyError) {
    return Response.json(serializeError(error), { status: 409 });
  }
  if (error instanceof ServiceUnavailableError) {
    return Response.json(serializeError(error), { status: 503 });
  }

  console.error(error);
  const body = serializeError(error);
  return Response.json(body, { status: 500 });
});
