import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import { GameOver, InvalidInput, engineMove, getPosition, legalMoves, validateMove } from "./chess.js";

const definition = protoLoader.loadSync(`${import.meta.dir}/../../proto/move_generator.proto`, {
  enums: String,
  defaults: true,
  oneofs: true,
});
const { MoveGenerator } = grpc.loadPackageDefinition(definition).chess.movegen.v1;

// INCIPIT TUT-03
function toProtoPosition({ fen, inCheck, status }) {
  return { fen, inCheck, status: `GAME_STATUS_${status.toUpperCase()}` };
}

function toGrpcError(error) {
  if (error instanceof InvalidInput) {
    return { code: grpc.status.INVALID_ARGUMENT, message: error.message };
  }
  if (error instanceof GameOver) {
    return { code: grpc.status.FAILED_PRECONDITION, message: error.message };
  }
  return { code: grpc.status.INTERNAL, message: "Unexpected move generator error" };
}
// FINIS TUT-03

const server = new grpc.Server();

server.addService(MoveGenerator.service, {
  GetPosition: (call, callback) => {
    try {
      callback(null, toProtoPosition(getPosition(call.request.fen)));
    } catch (error) {
      callback(toGrpcError(error));
    }
  },

  LegalMoves: (call, callback) => {
    try {
      const { fen, from } = call.request;
      callback(null, { moves: legalMoves(fen, from) });
    } catch (error) {
      callback(toGrpcError(error));
    }
  },

  ValidateMove: (call, callback) => {
    try {
      const { fen, move } = call.request;
      const position = validateMove(fen, move ?? undefined);
      if (position === null) {
        callback(null, { legal: false });
        return;
      }

      callback(null, { legal: true, position: toProtoPosition(position) });
    } catch (error) {
      callback(toGrpcError(error));
    }
  },

  EngineMove: (call, callback) => {
    try {
      const { fen, depth } = call.request;
      const { move, position } = engineMove(fen, depth);
      callback(null, { move, position: toProtoPosition(position) });
    } catch (error) {
      callback(toGrpcError(error));
    }
  },
});

const address = process.env.ADDRESS ?? "127.0.0.1:50051";
server.bindAsync(address, grpc.ServerCredentials.createInsecure(), (error) => {
  if (error) throw error;
  console.log(`Move generator listening on ${address}`);
});
