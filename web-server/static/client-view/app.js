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

function renderBoard(game) {
  const squares = [];

  for (let rank = 8; rank >= 1; rank -= 1) {
    for (let fileIndex = 0; fileIndex < files.length; fileIndex += 1) {
      const coordinate = `${files[fileIndex]}${rank}`;
      const square = document.createElement("button");
      square.type = "button";
      square.dataset.square = coordinate;
      square.classList.add("square", (rank + fileIndex) % 2 === 0 ? "light" : "dark");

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
// FINIS Task 4.3
