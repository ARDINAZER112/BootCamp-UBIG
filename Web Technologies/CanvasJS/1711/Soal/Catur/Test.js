function drawPiece(ctx, piece, col, row, cellSize) {
    if (!piece) return;

    const x = col * cellSize;
    const y = row * cellSize;
    const cx = x + cellSize / 2;
    const cy = y + cellSize / 2;
    const s = cellSize;

    ctx.save();

    const isWhite = piece.color === 'white';
    const fillColor = isWhite ? '#FFFFFF' : '#1E293B';
    const strokeColor = isWhite ? '#0F172A' : '#F8FAFC';
    const accentColor = isWhite ? '#475569' : '#CBD5E1';

    ctx.fillStyle = fillColor;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (piece.type) {
        case 'peasant':
            ctx.beginPath();
            ctx.arc(cx, cy - s * 0.15, s * 0.12, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(cx - s * 0.1, cy - s * 0.03);
            ctx.lineTo(cx + s * 0.1, cy - s * 0.03);
            ctx.lineTo(cx + s * 0.15, cy + s * 0.2);
            ctx.lineTo(cx - s * 0.15, cy + s * 0.2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.rect(cx - s * 0.2, cy + s * 0.2, s * 0.4, s * 0.08);
            ctx.fill();
            ctx.stroke();
            break;

        case 'rook':
            ctx.beginPath();
            ctx.rect(cx - s * 0.2, cy + s * 0.18, s * 0.4, s * 0.1);
            ctx.rect(cx - s * 0.16, cy - s * 0.12, s * 0.32, s * 0.3);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(cx - s * 0.2, cy - s * 0.12);
            ctx.lineTo(cx - s * 0.2, cy - s * 0.24);
            ctx.lineTo(cx - s * 0.11, cy - s * 0.24);
            ctx.lineTo(cx - s * 0.11, cy - s * 0.17);
            ctx.lineTo(cx - s * 0.04, cy - s * 0.17);
            ctx.lineTo(cx - s * 0.04, cy - s * 0.24);
            ctx.lineTo(cx + s * 0.04, cy - s * 0.24);
            ctx.lineTo(cx + s * 0.04, cy - s * 0.17);
            ctx.lineTo(cx + s * 0.11, cy - s * 0.17);
            ctx.lineTo(cx + s * 0.11, cy - s * 0.24);
            ctx.lineTo(cx + s * 0.2, cy - s * 0.24);
            ctx.lineTo(cx + s * 0.2, cy - s * 0.12);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            break;

        case 'knight':
            ctx.beginPath();
            ctx.moveTo(cx - s * 0.18, cy + s * 0.25);
            ctx.lineTo(cx + s * 0.18, cy + s * 0.25);
            ctx.lineTo(cx + s * 0.14, cy + s * 0.15);
            ctx.lineTo(cx + s * 0.08, cy - s * 0.05);
            ctx.lineTo(cx + s * 0.18, cy - s * 0.12);
            ctx.lineTo(cx + s * 0.12, cy - s * 0.26);
            ctx.lineTo(cx - s * 0.04, cy - s * 0.26);
            ctx.lineTo(cx - s * 0.2, cy - s * 0.1);
            ctx.lineTo(cx - s * 0.2, cy + s * 0.02);
            ctx.lineTo(cx - s * 0.08, cy - s * 0.02);
            ctx.lineTo(cx - s * 0.14, cy + s * 0.15);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.fillStyle = accentColor;
            ctx.arc(cx + s * 0.02, cy - s * 0.16, s * 0.03, 0, Math.PI * 2);
            ctx.fill();
            break;

        case 'bishop':
            ctx.beginPath();
            ctx.rect(cx - s * 0.18, cy + s * 0.2, s * 0.36, s * 0.08);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(cx - s * 0.14, cy + s * 0.2);
            ctx.bezierCurveTo(cx - s * 0.22, cy - s * 0.05, cx - s * 0.1, cy - s * 0.22, cx, cy - s * 0.24);
            ctx.bezierCurveTo(cx + s * 0.1, cy - s * 0.22, cx + s * 0.22, cy - s * 0.05, cx + s * 0.14, cy + s * 0.2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(cx, cy - s * 0.27, s * 0.04, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.strokeStyle = accentColor;
            ctx.moveTo(cx - s * 0.04, cy - s * 0.08);
            ctx.lineTo(cx + s * 0.06, cy - s * 0.14);
            ctx.stroke();
            break;

        case 'queen':
            ctx.beginPath();
            ctx.rect(cx - s * 0.2, cy + s * 0.2, s * 0.4, s * 0.08);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(cx - s * 0.16, cy + s * 0.2);
            ctx.lineTo(cx - s * 0.22, cy - s * 0.15);
            ctx.lineTo(cx - s * 0.09, cy + s * 0.02);
            ctx.lineTo(cx, cy - s * 0.22);
            ctx.lineTo(cx + s * 0.09, cy + s * 0.02);
            ctx.lineTo(cx + s * 0.22, cy - s * 0.15);
            ctx.lineTo(cx + s * 0.16, cy + s * 0.2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            const qDots = [-0.22, 0, 0.22];
            for (let i = 0; i < qDots.length; i++) {
                ctx.beginPath();
                const dy = qDots[i] === 0 ? -0.26 : -0.19;
                ctx.arc(cx + s * qDots[i], cy + s * dy, s * 0.035, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
            break;

        case 'king':
            ctx.beginPath();
            ctx.rect(cx - s * 0.2, cy + s * 0.2, s * 0.4, s * 0.08);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(cx - s * 0.16, cy + s * 0.2);
            ctx.lineTo(cx - s * 0.18, cy - s * 0.12);
            ctx.lineTo(cx + s * 0.18, cy - s * 0.12);
            ctx.lineTo(cx + s * 0.16, cy + s * 0.2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.strokeStyle = fillColor;
            ctx.lineWidth = 4;
            ctx.moveTo(cx - s * 0.12, cy - s * 0.05);
            ctx.lineTo(cx + s * 0.12, cy - s * 0.05);
            ctx.stroke();

            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = 2.5;

            ctx.beginPath();
            ctx.moveTo(cx, cy - s * 0.15);
            ctx.lineTo(cx, cy - s * 0.29);
            ctx.moveTo(cx - s * 0.06, cy - s * 0.23);
            ctx.lineTo(cx + s * 0.06, cy - s * 0.23);
            ctx.stroke();
            break;
    }

    ctx.restore();
}

// ===================================================
// GAME CATUR 2D - TAHAP 1: papan + bidak + panel dasar
// ===================================================

// ---------- 1. DOM & CONTEXT ----------
const canvas = document.getElementById('chessCanvas');
const ctx = canvas.getContext('2d');
canvas.width = 640;     // resolusi internal (jangan hanya andalkan CSS)
canvas.height = 640;

const turnText = document.getElementById('turnText');
const statusText = document.getElementById('statusText');
const capByWhite = document.getElementById('capturedByWhite');
const capByBlack = document.getElementById('capturedByBlack');
const resetBtn = document.getElementById('resetBtn');

// ---------- 2. KONSTANTA ----------
const COLS = 8;
const ROWS = 8;
const CELL_SIZE = 80;

const LIGHT_COLOR = '#f0d9b5';
const DARK_COLOR = '#b58863';

const BACK_ROW = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];

// ---------- 3. STATE (Single Source of Truth) ----------
// board[row][col] -> null atau { type, color, hasMoved }
let board = [];

const game = {
    turn: 'white',
    status: 'Playing',   // Playing | Check | Checkmate | Stalemate | Promotion
    selected: null,
    validMoves: [],
    enPassantTarget: null,
    captured: { white: [], black: [] },   // white = bidak putih yang tertangkap
    promotionPending: null
};

function initBoard() {
    board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));

    for (let c = 0; c < COLS; c++) {
        board[0][c] = { type: BACK_ROW[c], color: 'black', hasMoved: false };
        board[1][c] = { type: 'peasant', color: 'black', hasMoved: false };
        board[6][c] = { type: 'peasant', color: 'white', hasMoved: false };
        board[7][c] = { type: BACK_ROW[c], color: 'white', hasMoved: false };
    }
}

function resetGame() {
    initBoard();
    game.turn = 'white';
    game.status = 'Playing';
    game.selected = null;
    game.validMoves = [];
    game.enPassantTarget = null;
    game.captured = { white: [], black: [] };
    game.promotionPending = null;
    updatePanel();
    render();
}

// ---------- 4. HELPER ----------
function getMousePos(canvas, event) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: (event.clientX - rect.left) * (canvas.width / rect.width),
        y: (event.clientY - rect.top) * (canvas.height / rect.height)
    };
}

function isInsideBoard(row, col) {
    return row >= 0 && row < ROWS && col >= 0 && col < COLS;
}

// ---------- 5. RENDER (hanya membaca state) ----------
function renderBoard() {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? LIGHT_COLOR : DARK_COLOR;
            ctx.fillRect(c * CELL_SIZE, r * CELL_SIZE, CELL_SIZE, CELL_SIZE);
        }
    }
}

function renderPieces() {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            drawPiece(ctx, board[r][c], c, r, CELL_SIZE);   // col dulu, baru row
        }
    }
}

function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    renderBoard();
    // TAHAP 2: highlight petak terpilih + langkah valid di sini
    renderPieces();
}

// ---------- 6. PANEL DOM ----------
function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
}

function updatePanel() {
    turnText.textContent = capitalize(game.turn);
    statusText.textContent = game.status;

    // white = daftar bidak putih yang tertangkap -> ditampilkan di "Oleh Black"
    capByBlack.innerHTML = game.captured.white.map(t => `<span>${t}</span>`).join('');
    capByWhite.innerHTML = game.captured.black.map(t => `<span>${t}</span>`).join('');
}

// ---------- 7. EVENT ----------
resetBtn.addEventListener('click', resetGame);

// Sementara: cek konversi klik -> grid (dipakai di tahap 2)
canvas.addEventListener('click', (e) => {
    const mouse = getMousePos(canvas, e);
    const col = Math.floor(mouse.x / CELL_SIZE);
    const row = Math.floor(mouse.y / CELL_SIZE);
    if (isInsideBoard(row, col)) {
        console.log(`Klik: row=${row}, col=${col}`, board[row][col]);
    }
});

// ---------- 8. START ----------
resetGame();

// ===================================================
// TEMPLATE MENTOR: drawPiece (tidak diubah)
// ===================================================
function drawPiece(ctx, piece, col, row, cellSize) {
    if (!piece) return;

    const x = col * cellSize;
    const y = row * cellSize;
    const cx = x + cellSize / 2;
    const cy = y + cellSize / 2;
    const s = cellSize;

    ctx.save();

    const isWhite = piece.color === 'white';
    const fillColor = isWhite ? '#FFFFFF' : '#1E293B';
    const strokeColor = isWhite ? '#0F172A' : '#F8FAFC';
    const accentColor = isWhite ? '#475569' : '#CBD5E1';

    ctx.fillStyle = fillColor;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (piece.type) {
        case 'peasant':
            ctx.beginPath();
            ctx.arc(cx, cy - s * 0.15, s * 0.12, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(cx - s * 0.1, cy - s * 0.03);
            ctx.lineTo(cx + s * 0.1, cy - s * 0.03);
            ctx.lineTo(cx + s * 0.15, cy + s * 0.2);
            ctx.lineTo(cx - s * 0.15, cy + s * 0.2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.rect(cx - s * 0.2, cy + s * 0.2, s * 0.4, s * 0.08);
            ctx.fill();
            ctx.stroke();
            break;

        case 'rook':
            ctx.beginPath();
            ctx.rect(cx - s * 0.2, cy + s * 0.18, s * 0.4, s * 0.1);
            ctx.rect(cx - s * 0.16, cy - s * 0.12, s * 0.32, s * 0.3);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(cx - s * 0.2, cy - s * 0.12);
            ctx.lineTo(cx - s * 0.2, cy - s * 0.24);
            ctx.lineTo(cx - s * 0.11, cy - s * 0.24);
            ctx.lineTo(cx - s * 0.11, cy - s * 0.17);
            ctx.lineTo(cx - s * 0.04, cy - s * 0.17);
            ctx.lineTo(cx - s * 0.04, cy - s * 0.24);
            ctx.lineTo(cx + s * 0.04, cy - s * 0.24);
            ctx.lineTo(cx + s * 0.04, cy - s * 0.17);
            ctx.lineTo(cx + s * 0.11, cy - s * 0.17);
            ctx.lineTo(cx + s * 0.11, cy - s * 0.24);
            ctx.lineTo(cx + s * 0.2, cy - s * 0.24);
            ctx.lineTo(cx + s * 0.2, cy - s * 0.12);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            break;

        case 'knight':
            ctx.beginPath();
            ctx.moveTo(cx - s * 0.18, cy + s * 0.25);
            ctx.lineTo(cx + s * 0.18, cy + s * 0.25);
            ctx.lineTo(cx + s * 0.14, cy + s * 0.15);
            ctx.lineTo(cx + s * 0.08, cy - s * 0.05);
            ctx.lineTo(cx + s * 0.18, cy - s * 0.12);
            ctx.lineTo(cx + s * 0.12, cy - s * 0.26);
            ctx.lineTo(cx - s * 0.04, cy - s * 0.26);
            ctx.lineTo(cx - s * 0.2, cy - s * 0.1);
            ctx.lineTo(cx - s * 0.2, cy + s * 0.02);
            ctx.lineTo(cx - s * 0.08, cy - s * 0.02);
            ctx.lineTo(cx - s * 0.14, cy + s * 0.15);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.fillStyle = accentColor;
            ctx.arc(cx + s * 0.02, cy - s * 0.16, s * 0.03, 0, Math.PI * 2);
            ctx.fill();
            break;

        case 'bishop':
            ctx.beginPath();
            ctx.rect(cx - s * 0.18, cy + s * 0.2, s * 0.36, s * 0.08);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(cx - s * 0.14, cy + s * 0.2);
            ctx.bezierCurveTo(cx - s * 0.22, cy - s * 0.05, cx - s * 0.1, cy - s * 0.22, cx, cy - s * 0.24);
            ctx.bezierCurveTo(cx + s * 0.1, cy - s * 0.22, cx + s * 0.22, cy - s * 0.05, cx + s * 0.14, cy + s * 0.2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(cx, cy - s * 0.27, s * 0.04, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.strokeStyle = accentColor;
            ctx.moveTo(cx - s * 0.04, cy - s * 0.08);
            ctx.lineTo(cx + s * 0.06, cy - s * 0.14);
            ctx.stroke();
            break;

        case 'queen':
            ctx.beginPath();
            ctx.rect(cx - s * 0.2, cy + s * 0.2, s * 0.4, s * 0.08);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(cx - s * 0.16, cy + s * 0.2);
            ctx.lineTo(cx - s * 0.22, cy - s * 0.15);
            ctx.lineTo(cx - s * 0.09, cy + s * 0.02);
            ctx.lineTo(cx, cy - s * 0.22);
            ctx.lineTo(cx + s * 0.09, cy + s * 0.02);
            ctx.lineTo(cx + s * 0.22, cy - s * 0.15);
            ctx.lineTo(cx + s * 0.16, cy + s * 0.2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            const qDots = [-0.22, 0, 0.22];
            for (let i = 0; i < qDots.length; i++) {
                ctx.beginPath();
                const dy = qDots[i] === 0 ? -0.26 : -0.19;
                ctx.arc(cx + s * qDots[i], cy + s * dy, s * 0.035, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
            break;

        case 'king':
            ctx.beginPath();
            ctx.rect(cx - s * 0.2, cy + s * 0.2, s * 0.4, s * 0.08);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(cx - s * 0.16, cy + s * 0.2);
            ctx.lineTo(cx - s * 0.18, cy - s * 0.12);
            ctx.lineTo(cx + s * 0.18, cy - s * 0.12);
            ctx.lineTo(cx + s * 0.16, cy + s * 0.2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.strokeStyle = fillColor;
            ctx.lineWidth = 4;
            ctx.moveTo(cx - s * 0.12, cy - s * 0.05);
            ctx.lineTo(cx + s * 0.12, cy - s * 0.05);
            ctx.stroke();

            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = 2.5;

            ctx.beginPath();
            ctx.moveTo(cx, cy - s * 0.15);
            ctx.lineTo(cx, cy - s * 0.29);
            ctx.moveTo(cx - s * 0.06, cy - s * 0.23);
            ctx.lineTo(cx + s * 0.06, cy - s * 0.23);
            ctx.stroke();
            break;
    }

    ctx.restore();
}
