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

export async function legalMoves(fen, from) {
  Board.parse(fen);

  const response = await new Promise((resolve, reject) => {
    client.legalMoves({ fen, from }, (error, response) => {
      if (error) {
        reject(toModelError(error));
        return;
      }

      resolve(response);
    });
  });

  return response.moves.map(({ from, to, promotion }) => ({
    from,
    to,
    promotion: promotion ?? null,
  }));
}
