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

const RULES = {
    forcedCapture: false,
    multiJump: false,
};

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
let selected = null;
let validMoves = [];
let chainPiece = null;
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
    chainPiece = null;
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

//================================
// GAMES LOGIC 
//================================
function inBounds(row, col) {
    return row >= 0 && row < SIZE && col >= 0 && col < SIZE;
}

function opponentOf(color) {
    return color === WHITE ? BLACK : WHITE;
}

function colorName(color) {
    return color === WHITE ? 'Si Putih' : 'Si Hitam';
}

function getDirections(piece) {
    if (piece.king) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    return piece.color === WHITE ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
}

function getSimpleMoves(row, col) {
    const piece = board[row][col];
    const moves = [];
    for (const [dr, dc] of getDirections(piece)) {
        const r = row + dr;
        const c = col + dc;
        if (inBounds(r, c) && board[r][c] === null) {
            moves.push({ row: r, col: c, capture: null });
        }
    }
    return moves;
}

function getCaptureMoves(row, col) {
    const piece = board[row][col];
    const moves = [];
    for (const [dr, dc] of getDirections(piece)) {
        const midR = row + dr;
        const midC = col + dc;
        const landR = row + dr * 2;
        const landC = col + dc * 2;
        if (!inBounds(landR, landC)) continue;

        const mid = board[midR][midC];
        if (mid && mid.color !== piece.color && board[landR][landC] === null) {
            moves.push({ row: landR, col: landC, capture: { row: midR, col: midC } })
        }
    }
    return moves;
}

function colorHasCapture(color) {
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            const p = board[r][c];
            if (p && p.color === color && getCaptureMoves(r, c).length > 0) return true;
        }
    }
    return false;
}

function getValidMoves(row, col) {
    const piece = board[row][col];
    if (!piece) return [];

    const captures = getCaptureMoves(row, col);

    if (RULES.forcedCapture && colorHasCapture(piece.color)) return captures;

    return captures.concat(getSimpleMoves(row, col));
}

function hasAnyMove(color) {
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            const p = board[r][c];
            if (p && p.color === color && getValidMoves(r, c).length > 0) return true;
        }
    }
    return false;
}

function movePiece(from, move) {
    const piece = board[from.row][from.col];
    board[from.row][from.col] = null;
    board[move.row][move.col] = piece;

    let captured = false;
    if (move.capture) {
        board[move.capture.row][move.capture.col] = null;
        captured = true;
    }

    let promoted = false;
    if (!piece.king) {
        if (piece.color === WHITE && move.row === 0) promoted = true;
        if (piece.color === BLACK && move.row === SIZE - 1) promoted = true;
        if (promoted) piece.king = true;
    }
    return { captured, promoted };
}

function switchTurn() {
    turn = opponentOf(turn);
}

function checkGameEnd() {
    const winner = opponentOf(turn);
    if (countPieces(turn) === 0) {
        gameOver = true;
        showWinner(winner, 'Semua bidak ' + colorName(turn) + ' telah habis');
    } else if (!hasAnyMove(turn)) {
        gameOver = true;
        showWinner(winner, colorName(turn) + 'Tidak memiliki langkah yang sah ');
    }
}

// ===============================
// RENDERING BOARD 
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

    ctx.beginPath();
    ctx.arc(x, y, 32, 0, Math.PI * 2);
    ctx.fillStyle = isBlack ? COLORS.blackFill : COLORS.whiteFill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = isBlack ? COLORS.blackStroke : COLORS.whiteStroke;
    ctx.stroke();

    if (piece.king) {
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.king;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = isBlack ? COLORS.blackFill : COLORS.whiteStroke;
        ctx.stroke();
    }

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
    turnEl.textContent = "Giliran: " + colorName(turn);
    whiteCountEl.textContent = countPieces(WHITE);
    blackCountEl.textContent = countPieces(BLACK);
}

function showWinner(color, reason) {
    winnerText.textContent = colorName(color) + " Menang!";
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
    const scaleX = canvas.width / canvas.clientWidth;
    const scaleY = canvas.height / canvas.clientHeight;
    const x = (e.clientX - rect.left - canvas.clientLeft) * scaleX;
    const y = (e.clientY - rect.top - canvas.clientTop) * scaleY;

    const col = Math.floor(x / CELL);
    const row = Math.floor(y / CELL);

    if (row < 0 || row >= SIZE || col < 0 || col >= SIZE) return null;
    return { row, col };
}

function handleClick(e) {
    if (gameOver) return;

    const cell = getCellFromEvent(e);
    if (!cell) return;

    if (selected) {
        const move = validMoves.find(m => m.row === cell.row && m.col === cell.col);
        if (move) {
            const result = movePiece(selected, move);

            if (RULES.multiJump && result.captured && !result.promoted) {
                const more = getCaptureMoves(move.row, move.col);
                if (more.length > 0) {
                    selected = { row: move.row, col: move.col };
                    chainPiece = selected;
                    validMoves = more;
                    updateHUD();
                    render();
                    return;
                }
            }

            selected = null;
            validMoves = [];
            chainPiece = null;
            switchTurn();
            updateHUD();
            render();
            checkGameEnd();
            return;
        }
    }

    if (chainPiece) return;

    const piece = board[cell.row][cell.col];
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