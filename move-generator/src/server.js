import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import { GameOver, InvalidInput, engineMove, legalMoves, validateMove } from "./chess.js";

const definition = protoLoader.loadSync(`${import.meta.dir}/../../proto/move_generator.proto`, {
  enums: String,
  defaults: true,
  oneofs: true,
});
const { MoveGenerator } = grpc.loadPackageDefinition(definition).chess.movegen.v1;

// INCIPIT TUT-03
// Convert between the messages of your contract and the values of chess.js.
// Turn the errors of chess.js into gRPC status codes.
// FINIS TUT-03

const server = new grpc.Server();

server.addService(MoveGenerator.service, {
  LegalMoves: (call, callback) => {
    // INCIPIT TUT-03
    // Answer with the legal moves of the position, optionally of a single piece.
    // FINIS TUT-03
  },

  ValidateMove: (call, callback) => {
    // INCIPIT TUT-03
    // Answer whether the move is legal and, if it is, with the position after it.
    // FINIS TUT-03
  },

  EngineMove: (call, callback) => {
    // INCIPIT TUT-03
    // Answer with the move of the engine and the position after it.
    // FINIS TUT-03
  },
});

const address = process.env.ADDRESS ?? "127.0.0.1:50051";
server.bindAsync(address, grpc.ServerCredentials.createInsecure(), (error) => {
  if (error) throw error;
  console.log(`Move generator listening on ${address}`);
});
