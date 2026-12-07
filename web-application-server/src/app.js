import { Hono } from "hono";
import api from "./controller/api.js";
import { FenError } from "./errors.js";
import { serializeError, serializeFenError } from "./server-view/serialize.js";

export const app = new Hono();

app.route("/api", api);

app.onError((error) => {
  if (error instanceof FenError) {
    const body = serializeFenError(error);
    return Response.json(body, { status: 400 });
  }

  console.error(error);
  const body = serializeError(error);
  return Response.json(body, { status: 500 });
});
