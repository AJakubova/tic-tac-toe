const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");
const restartBtn = document.getElementById("restart");

let board;
let gameOver;
let cells = [];

function createBoard() {
  boardEl.innerHTML = "";
  cells = [];
  for (let i = 0; i < 9; i++) {
    const cell = document.createElement("button");
    cell.className = "cell";
    cell.addEventListener("click", () => playerMove(i));
    boardEl.appendChild(cell);
    cells.push(cell);
  }
}

function startGame() {
  board = Array(9).fill(null);
  gameOver = false;
  createBoard();
  statusEl.textContent = "Du bist dran (X)";
}

function setMark(index, mark) {
  board[index] = mark;
  cells[index].textContent = mark;
  cells[index].classList.add(mark.toLowerCase());
  cells[index].disabled = true;
}

function findWinner() {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { mark: board[a], line };
    }
  }
  return null;
}

function checkEnd() {
  const winner = findWinner();
  if (winner) {
    gameOver = true;
    winner.line.forEach((i) => cells[i].classList.add("win"));
    cells.forEach((c) => (c.disabled = true));
    statusEl.textContent = winner.mark === "X" ? "Du gewinnst! :)" : "Computer gewinnt!";
    return true;
  }
  if (board.every((c) => c)) {
    gameOver = true;
    statusEl.textContent = "Unentschieden!";
    return true;
  }
  return false;
}

function playerMove(index) {
  if (gameOver || board[index]) return;
  setMark(index, "X");
  if (checkEnd()) return;

  statusEl.textContent = "Computer denkt...";
  cells.forEach((c) => (c.disabled = true));
  setTimeout(computerMove, 500);
}

function computerMove() {
  const free = board.map((v, i) => (v ? null : i)).filter((i) => i !== null);
  const choice = free[Math.floor(Math.random() * free.length)];
  setMark(choice, "O");
  if (checkEnd()) return;

  cells.forEach((c, i) => (c.disabled = board[i] !== null));
  statusEl.textContent = "Du bist dran (X)";
}

restartBtn.addEventListener("click", startGame);
startGame();
