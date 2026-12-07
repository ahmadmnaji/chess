import { app } from "./app.js";

const configuredPort = process.env.PORT ?? 3000;
const port = Number(configuredPort);

const server = Bun.serve({
  hostname: "127.0.0.1",
  port,
  fetch: app.fetch,
});

console.log(`Web application server listening on ${server.url}`);
