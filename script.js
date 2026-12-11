const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");
const restartBtn = document.getElementById("restart");
const soundBtn = document.getElementById("sound");
const resetScoreBtn = document.getElementById("reset-score");
const levelBtns = document.querySelectorAll(".level");
const scoreEls = {
  player: document.getElementById("score-player"),
  draw: document.getElementById("score-draw"),
  computer: document.getElementById("score-computer"),
};

let board;
let gameOver;
let cells = [];
let computerTimer = null;

let level = localStorage.getItem("ttt-level") || "easy";
let soundOn = localStorage.getItem("ttt-sound") !== "off";
let score = JSON.parse(localStorage.getItem("ttt-score") || "null") || {
  player: 0,
  draw: 0,
  computer: 0,
};

// ---------- Sound ----------

let audioCtx = null;

function beep(freq, duration = 0.1, type = "square", delay = 0) {
  if (!soundOn) return;
  audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
  const start = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.08, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(start);
  osc.stop(start + duration);
}

const sounds = {
  player: () => beep(660, 0.1),
  computer: () => beep(330, 0.1),
  win: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.15, "square", i * 0.12)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => beep(f, 0.2, "sawtooth", i * 0.15)),
  draw: () => [440, 440].forEach((f, i) => beep(f, 0.15, "triangle", i * 0.2)),
};

// ---------- Anzeige ----------

function updateScore() {
  scoreEls.player.textContent = score.player;
  scoreEls.draw.textContent = score.draw;
  scoreEls.computer.textContent = score.computer;
  localStorage.setItem("ttt-score", JSON.stringify(score));
}

function updateLevelButtons() {
  levelBtns.forEach((b) => b.classList.toggle("active", b.dataset.level === level));
}

function updateSoundButton() {
  soundBtn.textContent = soundOn ? "Sound: AN" : "Sound: AUS";
}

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

// ---------- Spiellogik ----------

function startGame() {
  clearTimeout(computerTimer);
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

function winnerOf(b) {
  for (const line of WIN_LINES) {
    const [x, y, z] = line;
    if (b[x] && b[x] === b[y] && b[x] === b[z]) {
      return { mark: b[x], line };
    }
  }
  return null;
}

function freeCells(b) {
  return b.map((v, i) => (v ? null : i)).filter((i) => i !== null);
}

function checkEnd() {
  const winner = winnerOf(board);
  if (winner) {
    gameOver = true;
    winner.line.forEach((i) => cells[i].classList.add("win"));
    cells.forEach((c) => (c.disabled = true));
    if (winner.mark === "X") {
      score.player++;
      statusEl.textContent = "Du gewinnst! :)";
      sounds.win();
    } else {
      score.computer++;
      statusEl.textContent = "Computer gewinnt!";
      sounds.lose();
    }
    updateScore();
    return true;
  }
  if (freeCells(board).length === 0) {
    gameOver = true;
    score.draw++;
    statusEl.textContent = "Unentschieden!";
    sounds.draw();
    updateScore();
    return true;
  }
  return false;
}

function playerMove(index) {
  if (gameOver || board[index]) return;
  setMark(index, "X");
  sounds.player();
  if (checkEnd()) return;

  statusEl.textContent = "Computer denkt...";
  cells.forEach((c) => (c.disabled = true));
  computerTimer = setTimeout(computerMove, 500);
}

function computerMove() {
  const choice = pickMove();
  setMark(choice, "O");
  sounds.computer();
  if (checkEnd()) return;

  cells.forEach((c, i) => (c.disabled = board[i] !== null));
  statusEl.textContent = "Du bist dran (X)";
}

// ---------- Computer-Gehirn ----------

function pickMove() {
  if (level === "hard") return bestMove();
  if (level === "medium") return mediumMove();
  return randomMove();
}

function randomMove() {
  const free = freeCells(board);
  return free[Math.floor(Math.random() * free.length)];
}

// Gewinnt wenn möglich, blockt deinen Gewinn, sonst Mitte, sonst zufällig.
function mediumMove() {
  const winNow = findLineMove("O");
  if (winNow !== null) return winNow;
  const block = findLineMove("X");
  if (block !== null) return block;
  if (!board[4]) return 4;
  return randomMove();
}

function findLineMove(mark) {
  for (const i of freeCells(board)) {
    board[i] = mark;
    const wins = winnerOf(board);
    board[i] = null;
    if (wins) return i;
  }
  return null;
}

// Minimax: der Computer probiert alle Züge durch und wählt den besten.
function bestMove() {
  let bestScore = -Infinity;
  let moves = [];
  for (const i of freeCells(board)) {
    board[i] = "O";
    const s = minimax(board, false, 0);
    board[i] = null;
    if (s > bestScore) {
      bestScore = s;
      moves = [i];
    } else if (s === bestScore) {
      moves.push(i);
    }
  }
  return moves[Math.floor(Math.random() * moves.length)];
}

function minimax(b, computerTurn, depth) {
  const w = winnerOf(b);
  if (w) return w.mark === "O" ? 10 - depth : depth - 10;
  const free = freeCells(b);
  if (free.length === 0) return 0;

  let best = computerTurn ? -Infinity : Infinity;
  for (const i of free) {
    b[i] = computerTurn ? "O" : "X";
    const s = minimax(b, !computerTurn, depth + 1);
    b[i] = null;
    best = computerTurn ? Math.max(best, s) : Math.min(best, s);
  }
  return best;
}

// ---------- Knöpfe ----------

levelBtns.forEach((btn) =>
  btn.addEventListener("click", () => {
    level = btn.dataset.level;
    localStorage.setItem("ttt-level", level);
    updateLevelButtons();
    startGame();
  })
);

soundBtn.addEventListener("click", () => {
  soundOn = !soundOn;
  localStorage.setItem("ttt-sound", soundOn ? "on" : "off");
  updateSoundButton();
  sounds.player();
});

resetScoreBtn.addEventListener("click", () => {
  score = { player: 0, draw: 0, computer: 0 };
  updateScore();
});

restartBtn.addEventListener("click", startGame);

updateLevelButtons();
updateSoundButton();
updateScore();
startGame();
