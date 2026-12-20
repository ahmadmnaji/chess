import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export async function startMoveGenerator() {
  const directory = await mkdtemp(join(tmpdir(), "chess-grpc-"));
  const socket = join(directory, "engine.sock");
  const address = `unix:${socket}`;
  const generator = Bun.spawn([process.execPath, "src/server.js"], {
    cwd: fileURLToPath(new URL("../../move-generator/", import.meta.url)),
    env: { ...Bun.env, ADDRESS: address },
    stdout: "ignore",
    stderr: "inherit",
  });

  async function stop() {
    generator.kill();
    await generator.exited;
    await rm(directory, { recursive: true, force: true });
  }

  const deadline = Date.now() + 3000;
  while (generator.exitCode === null && !existsSync(socket) && Date.now() < deadline) {
    await Bun.sleep(10);
  }
  if (!existsSync(socket) || generator.exitCode !== null) {
    await stop();
    throw new Error("The integration test move generator did not start");
  }
  return { address, stop };
}

export async function loadApp(address) {
  const previous = Bun.env.MOVE_GENERATOR;
  Bun.env.MOVE_GENERATOR = address;
  try {
    const { app } = await import("../src/app.js");
    return app;
  } finally {
    if (previous === undefined) {
      delete Bun.env.MOVE_GENERATOR;
    } else {
      Bun.env.MOVE_GENERATOR = previous;
    }
  }
}

export function postJson(app, path, body) {
  return app.request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
