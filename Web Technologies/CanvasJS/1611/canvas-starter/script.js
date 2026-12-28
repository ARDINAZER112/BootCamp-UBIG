// ===============================
// KONSTANTA
// ===============================
const SIZE = 8;
const CELL = 80; // 640 / 8

const COLORS = {
  light: "#e2e8f0",
  dark: "#334155",
  blackFill: "#0f172a",
  blackStroke: "#e2e8f0",
  whiteFill: "#f8fafc",
  whiteStroke: "#334155",
  select: "#fbbf24",
  king: "#fbbf24",
  hint: "rgba(251, 191, 36, 0.85)",
};

const WHITE = "white";
const BLACK = "black";

// ===============================
// ELEMEN DOM
// ===============================
const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const turnEl = document.getElementById("turn");
const whiteCountEl = document.getElementById("whiteCount");
const blackCountEl = document.getElementById("blackCount");
const resetBtn = document.getElementById("resetBtn");
const winnerModal = document.getElementById("winnerModal");
const winnerText = document.getElementById("winnerText");
const winnerReason = document.getElementById("winnerReason");
const playAgainBtn = document.getElementById("playAgainBtn");

// ===============================
// STATE (Single Source of Truth)
// board[row][col] = null | { color: "white" | "black", king: boolean }
// ===============================
let board = [];
let turn = WHITE;
let selected = null; // { row, col } atau null
let validMoves = []; // [{ row, col }, ...]
let gameOver = false;

// ===============================
// INISIALISASI
// ===============================
function isDarkSquare(row, col) {
  return (row + col) % 2 === 1;
}

function initBoard() {
  board = [];
  for (let r = 0; r < SIZE; r++) {
    const rowArr = [];
    for (let c = 0; c < SIZE; c++) {
      let piece = null;
      if (isDarkSquare(r, c)) {
        if (r <= 2) piece = { color: BLACK, king: false };
        else if (r >= 5) piece = { color: WHITE, king: false };
      }
      rowArr.push(piece);
    }
    board.push(rowArr);
  }
  turn = WHITE;
  selected = null;
  validMoves = [];
  gameOver = false;
}

function countPieces(color) {
  let n = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] && board[r][c].color === color) n++;
    }
  }
  return n;
}

// ===============================
// RENDER (hanya menggambar, tanpa logika game)
// ===============================
function drawBoard() {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      ctx.fillStyle = isDarkSquare(r, c) ? COLORS.dark : COLORS.light;
      ctx.fillRect(c * CELL, r * CELL, CELL, CELL);
    }
  }
}

function drawValidMoves() {
  ctx.fillStyle = COLORS.hint;
  for (const m of validMoves) {
    ctx.beginPath();
    ctx.arc(m.col * CELL + CELL / 2, m.row * CELL + CELL / 2, 12, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPiece(row, col, piece) {
  const x = col * CELL + CELL / 2;
  const y = row * CELL + CELL / 2;
  const isBlack = piece.color === BLACK;

  // Badan bidak
  ctx.beginPath();
  ctx.arc(x, y, 32, 0, Math.PI * 2);
  ctx.fillStyle = isBlack ? COLORS.blackFill : COLORS.whiteFill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = isBlack ? COLORS.blackStroke : COLORS.whiteStroke;
  ctx.stroke();

  // Penanda King: lingkaran dalam emas
  if (piece.king) {
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.king;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isBlack ? COLORS.blackFill : COLORS.whiteStroke;
    ctx.stroke();
  }

  // Cincin sorotan bidak terpilih
  if (selected && selected.row === row && selected.col === col) {
    ctx.beginPath();
    ctx.arc(x, y, 37, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = COLORS.select;
    ctx.stroke();
  }
}

function drawPieces() {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c]) drawPiece(r, c, board[r][c]);
    }
  }
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBoard();
  drawValidMoves();
  drawPieces();
}

// ===============================
// HUD & MODAL
// ===============================
function updateHUD() {
  turnEl.textContent = "Giliran: " + (turn === WHITE ? "Putih" : "Hitam");
  whiteCountEl.textContent = countPieces(WHITE);
  blackCountEl.textContent = countPieces(BLACK);
}

function showWinner(color, reason) {
  winnerText.textContent = (color === WHITE ? "Putih" : "Hitam") + " Menang!";
  winnerReason.textContent = reason;
  winnerModal.classList.remove("hidden");
}

function hideWinner() {
  winnerModal.classList.add("hidden");
}

// ===============================
// INPUT: konversi pixel -> row, col
// ===============================
function getCellFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  // Skala jaga-jaga jika ukuran tampilan berbeda dari resolusi canvas
  const scaleX = canvas.width / canvas.clientWidth;
  const scaleY = canvas.height / canvas.clientHeight;
  const x = (e.clientX - rect.left - canvas.clientLeft) * scaleX;
  const y = (e.clientY - rect.top - canvas.clientTop) * scaleY;

  const col = Math.floor(x / CELL);
  const row = Math.floor(y / CELL);

  if (row < 0 || row >= SIZE || col < 0 || col >= SIZE) return null;
  return { row, col };
}

// TAHAP 2: akan diisi (aturan gerak diagonal, capture, dll.)
function getValidMoves(row, col) {
  return [];
}

function handleClick(e) {
  if (gameOver) return;

  const cell = getCellFromEvent(e);
  if (!cell) return;

  const piece = board[cell.row][cell.col];

  // Sementara: hanya memilih bidak milik pemain yang sedang giliran
  if (piece && piece.color === turn) {
    selected = { row: cell.row, col: cell.col };
    validMoves = getValidMoves(cell.row, cell.col);
  } else {
    selected = null;
    validMoves = [];
  }

  render();
}

// ===============================
// RESET & START
// ===============================
function resetGame() {
  initBoard();
  hideWinner();
  updateHUD();
  render();
}

canvas.addEventListener("click", handleClick);
resetBtn.addEventListener("click", resetGame);
playAgainBtn.addEventListener("click", resetGame);

resetGame();