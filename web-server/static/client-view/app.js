// INCIPIT Task 4.1
const main = document.createElement("main");
const form = document.createElement("form");
const fenInput = document.createElement("input");
fenInput.name = "fen";
fenInput.placeholder = "Start position (FEN)";
fenInput.setAttribute("aria-label", "Start position (FEN)");

const newGameButton = document.createElement("button");
newGameButton.type = "submit";
newGameButton.textContent = "New game";
form.append(fenInput, newGameButton);

const board = document.createElement("div");
board.id = "board";

const errorArea = document.createElement("p");
errorArea.id = "error";
errorArea.setAttribute("role", "alert");

main.append(form, board, errorArea);
document.body.append(main);

const files = "abcdefgh";

function renderBoard(game, selectedSquare = null, legalMoves = []) {
  const squares = [];

  for (let rank = 8; rank >= 1; rank -= 1) {
    for (let fileIndex = 0; fileIndex < files.length; fileIndex += 1) {
      const coordinate = `${files[fileIndex]}${rank}`;
      const square = document.createElement("button");
      square.type = "button";
      square.dataset.square = coordinate;
      square.classList.add("square", (rank + fileIndex) % 2 === 0 ? "light" : "dark");
      if (coordinate === selectedSquare) {
        square.classList.add("selected");
      }
      if (legalMoves.some((move) => move.to === coordinate)) {
        square.classList.add("target");
      }
      if (coordinate === game?.lastMove?.from || coordinate === game?.lastMove?.to) {
        square.classList.add("last-move");
      }

      const piece = game?.pieces.find((piece) => piece.square === coordinate);
      square.setAttribute("aria-label", piece ? `${coordinate}: ${piece.color} ${piece.name}` : coordinate);
      if (piece) {
        const image = document.createElement("img");
        image.src = `/static/pieces/${piece.color[0]}${piece.letter.toUpperCase()}.svg`;
        image.alt = "";
        square.append(image);
      }

      squares.push(square);
    }
  }

  board.replaceChildren(...squares);
}

renderBoard();
// FINIS Task 4.1

// INCIPIT Task 4.2
const loadingMessage = document.createElement("p");
loadingMessage.setAttribute("role", "status");
loadingMessage.textContent = "Loading…";
loadingMessage.hidden = true;
form.append(loadingMessage);

let busy = false;

async function request(url, method, body) {
  if (busy) {
    return;
  }

  busy = true;
  loadingMessage.hidden = false;
  errorArea.textContent = "";

  try {
    const options = { method };
    if (body !== undefined) {
      options.headers = { "Content-Type": "application/json" };
      options.body = JSON.stringify(body);
    }

    let response;
    try {
      response = await fetch(url, options);
    } catch {
      errorArea.textContent = "Could not reach the server.";
      return;
    }

    const data = await response.json().catch(() => undefined);
    if (!response.ok) {
      errorArea.textContent = data?.error || `Request failed (HTTP ${response.status}).`;
      return;
    }
    if (data === undefined) {
      errorArea.textContent = "The server returned an invalid response.";
      return;
    }
    return data;
  } finally {
    busy = false;
    loadingMessage.hidden = true;
  }
}
// FINIS Task 4.2

// INCIPIT Task 4.3
const state = { game: null, selectedSquare: null, legalMoves: [] };

function showGame(game) {
  state.game = game;
  state.selectedSquare = null;
  state.legalMoves = [];
  renderBoard(game);
}

async function requestEngineMoveIfNeeded() {
  const game = state.game;
  if (game.status !== "ongoing" || game.sideToMove !== "black") {
    return;
  }

  const updated = await request(`/api/games/${game.id}/engine-move`, "POST");
  if (updated) {
    showGame(updated);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy) {
    return;
  }

  const fen = fenInput.value.trim();
  const game = await request("/api/games", "POST", fen === "" ? undefined : { fen });
  if (game) {
    showGame(game);
    await requestEngineMoveIfNeeded();
  }
});

board.addEventListener("click", async (event) => {
  const coordinate = event.target.closest("button.square")?.dataset.square;
  const game = state.game;
  if (!coordinate || busy || game?.status !== "ongoing" || game.sideToMove !== "white") {
    return;
  }

  const move = state.legalMoves.find(
    (move) => move.to === coordinate && (move.promotion === null || move.promotion === "q"),
  );
  if (move) {
    const { from, to, promotion } = move;
    const body = promotion === "q" ? { from, to, promotion } : { from, to };
    const updated = await request(`/api/games/${game.id}/moves`, "POST", body);
    if (updated) {
      showGame(updated);
      await requestEngineMoveIfNeeded();
    }
    return;
  }

  const piece = game.pieces.find((piece) => piece.square === coordinate);
  if (piece?.color !== "white") {
    return;
  }

  const moves = await request(`/api/games/${game.id}/legal-moves?from=${coordinate}`, "GET");
  if (moves) {
    state.selectedSquare = coordinate;
    state.legalMoves = moves;
    renderBoard(game, state.selectedSquare, state.legalMoves);
  }
});
// FINIS Task 4.3
