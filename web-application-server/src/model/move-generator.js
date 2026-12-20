import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import Board from "../board.js";
import { GameOverError, InvalidInputError, ServiceUnavailableError } from "../errors.js";

const definition = protoLoader.loadSync(`${import.meta.dir}/../../../proto/move_generator.proto`, {
  enums: String,
  defaults: true,
  oneofs: true,
});
const { MoveGenerator } = grpc.loadPackageDefinition(definition).chess.movegen.v1;

const client = new MoveGenerator(process.env.MOVE_GENERATOR ?? "127.0.0.1:50051", grpc.credentials.createInsecure());

function toModelError(error) {
  switch (error.code) {
    case grpc.status.INVALID_ARGUMENT:
      return new InvalidInputError(error.message);
    case grpc.status.FAILED_PRECONDITION:
      return new GameOverError(error.message);
    case grpc.status.UNAVAILABLE:
      return new ServiceUnavailableError(error.message);
    default:
      return new Error(error.message);
  }
}

function callMoveGenerator(method, request) {
  Board.parse(request.fen);

  return new Promise((resolve, reject) => {
    client[method](request, (error, response) => {
      if (error) {
        reject(toModelError(error));
        return;
      }

      resolve(response);
    });
  });
}

function toModelMove({ from, to, promotion }) {
  return { from, to, promotion: promotion ?? null };
}

function toModelPosition({ fen, inCheck, status }) {
  return { fen, inCheck, status: status.replace(/^GAME_STATUS_/, "").toLowerCase() };
}

export async function getPosition(fen) {
  const position = await callMoveGenerator("getPosition", { fen });
  return toModelPosition(position);
}

export async function legalMoves(fen, from) {
  const { moves } = await callMoveGenerator("legalMoves", { fen, from });
  return moves.map(toModelMove);
}

export async function validateMove(fen, move) {
  const { legal, position } = await callMoveGenerator("validateMove", { fen, move });
  return legal ? toModelPosition(position) : null;
}

export async function engineMove(fen, depth) {
  const { move, position } = await callMoveGenerator("engineMove", { fen, depth });
  return { move: toModelMove(move), position: toModelPosition(position) };
}
