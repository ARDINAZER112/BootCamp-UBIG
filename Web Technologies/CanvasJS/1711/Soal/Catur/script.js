const canvas = document.getElementById('chessCanvas');
const ctx = canvas.getContext('2d');
canvas.width = 640;
canvas.height = 640;

const turnText = document.getElementById('turnText');
const statusText = document.getElementById('statusText');
const resetBtn = document.getElementById('resetBtn');
const capByWhite = document.getElementById('captureByWhite');
const capByBlack = document.getElementById('captureByBlack');
const promotionOverlay = document.getElementById('promotionOverlay');
const promotionOptions = document.getElementById('promotionOptions');
const gameOverOverlay = document.getElementById('gameOverOverlay');
const gameOverTitle = document.getElementById('gameOverTitle');
const gameOverMessage = document.getElementById('gameOverMessage');
const playAgainBtn = document.getElementById('playAgainBtn');
const viewBoardBtn = document.getElementById('viewBoardBtn');

const COLS = 8;
const ROWS = 8;
const CELL_SIZE = 80;

const LIGHT_COLOR = '#f0d9b5';
const DARK_COLOR = '#b58863';
const CAPTURED_SIZE = 40;
const PROMOTION_SIZE = 64;
const PROMOTION_TYPES = ['queen', 'rook', 'bishop', 'knight'];

const BACK_ROW = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];

let board = [];
let gameOverDismissed = false;

const game = {
    turn: 'white',
    status: 'Playing',
    selected: null,
    validMoves: [],
    enPassantTarget: null,
    captured: { white: [], black: [] },
    promotionPending: null,
};

function initBoard() {
    board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));

    for (let c = 0; c < COLS; c++) {
        board[0][c] = { type: BACK_ROW[c], color: 'black', hasMoved: false }
        board[1][c] = { type: 'peasant', color: 'black', hasMoved: false }
        board[6][c] = { type: 'peasant', color: 'white', hasMoved: false }
        board[7][c] = { type: BACK_ROW[c], color: 'white', hasMoved: false }
    }
}

function resetGame() {
    initBoard();
    game.turn = 'white';
    game.status = 'Playing';
    game.selected = null;
    game.validMoves = [];
    game.captured = { white: [], black: [] };
    game.enPassantTarget = null;
    game.promotionPending = null;
    promotionOverlay.classList.add('hidden');
    gameOverDismissed = false;
    updatePanel();
    render();
}

function getMousePos(canvas, event) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: (event.clientX - rect.left) * (canvas.width / rect.width),
        y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
}

function isInsideBoard(row, col) {
    return row >= 0 && row < ROWS && col >= 0 && col < COLS;
}

// =====================================================
// TAHAP 2A: LANGKAH BIDAK (pseudo-legal, belum cek skak)
// =====================================================
function opponent(color) {
    return color === 'white' ? 'black' : 'white';
}

const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const QUEEN_DIRS = [...ROOK_DIRS, ...BISHOP_DIRS];
const KNIGHT_OFFSETS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KING_OFFSETS = QUEEN_DIRS;

// Bidak peluncur: rook, bishop, queen
function slideMoves(row, col, color, dirs) {
    const moves = [];
    for (const [dr, dc] of dirs) {
        let r = row + dr;
        let c = col + dc;
        while (isInsideBoard(r, c)) {
            if (!board[r][c]) {
                moves.push({ row: r, col: c });
            } else {
                if (board[r][c].color !== color) {
                    moves.push({ row: r, col: c });
                }
                break;
            }
            r += dr;
            c += dc;
        }
    }
    return moves;
}

// Bidak langkah tetap: knight, king
function stepMoves(row, col, color, offsets) {
    const moves = [];
    for (const [dr, dc] of offsets) {
        const r = row + dr;
        const c = col + dc;
        if (!isInsideBoard(r, c)) continue;
        if (!board[r][c] || board[r][c].color !== color) {
            moves.push({ row: r, col: c });
        }
    }
    return moves;
}

function peasantMoves(row, col, piece) {
    const moves = [];
    const dir = piece.color === 'white' ? -1 : 1;

    // maju 1 (harus kosong)
    const r1 = row + dir;
    if (isInsideBoard(r1, col) && !board[r1][col]) {
        moves.push({ row: r1, col: col });

        // maju 2 (belum pernah bergerak, kedua petak kosong)
        const r2 = row + dir * 2;
        if (!piece.hasMoved && isInsideBoard(r2, col) && !board[r2][col]) {
            moves.push({ row: r2, col: col });
        }
    }

    // tangkap diagonal (harus ada lawan)
    for (const dc of [-1, 1]) {
        const c = col + dc;
        if (isInsideBoard(r1, c) && board[r1][c] && board[r1][c].color !== piece.color) {
            moves.push({ row: r1, col: c });
        }

        // en passant: petak tujuan = petak yang dilompati pion lawan
        const victim = isInsideBoard(row, c) ? board[row][c] : null;
        if (game.enPassantTarget
            && game.enPassantTarget.row === r1
            && game.enPassantTarget.col === c
            && victim && victim.type === 'peasant' && victim.color !== piece.color) {
            moves.push({ row: r1, col: c });
        }
    }

    // TAHAP 7: en passant ditambahkan di sini
    return moves;
}

function castleMoves(row, col, king) {
    const moves = [];
    if (king.hasMoved) return moves;

    const homeRow = king.color === 'white' ? 7 : 0;
    if (row !== homeRow || col !== 4) return moves;

    const enemy = opponent(king.color);

    // raja tidak boleh sedang skak
    if (isSquareAttacked(row, col, enemy)) return moves;

    // sisi raja (kingside): benteng kolom 7, raja mendarat di kolom 6
    const kingRook = board[row][7];
    if (kingRook && kingRook.type === 'rook' && kingRook.color === king.color && !kingRook.hasMoved
        && !board[row][5] && !board[row][6]
        && !isSquareAttacked(row, 5, enemy) && !isSquareAttacked(row, 6, enemy)) {
        moves.push({ row: row, col: 6 });
    }

    // sisi menteri (queenside): benteng kolom 0, raja mendarat di kolom 2
    const queenRook = board[row][0];
    if (queenRook && queenRook.type === 'rook' && queenRook.color === king.color && !queenRook.hasMoved
        && !board[row][1] && !board[row][2] && !board[row][3]
        && !isSquareAttacked(row, 3, enemy) && !isSquareAttacked(row, 2, enemy)) {
        moves.push({ row: row, col: 2 });
    }

    return moves;
}

function getPseudoMoves(row, col) {
    const piece = board[row][col];
    if (!piece) return [];

    switch (piece.type) {
        case 'peasant': return peasantMoves(row, col, piece);
        case 'rook': return slideMoves(row, col, piece.color, ROOK_DIRS);
        case 'bishop': return slideMoves(row, col, piece.color, BISHOP_DIRS);
        case 'queen': return slideMoves(row, col, piece.color, QUEEN_DIRS);
        case 'knight': return stepMoves(row, col, piece.color, KNIGHT_OFFSETS);
        case 'king': return [...stepMoves(row, col, piece.color, KING_OFFSETS), ...castleMoves(row, col, piece)];
        default: return [];
    }
}

// =====================================================
// TAHAP 4: LANGKAH LEGAL (anti-self-check)
// =====================================================
function findKing(color) {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            const p = board[r][c];
            if (p && p.type === 'king' && p.color === color) {
                return { row: r, col: c };
            }
        }
    }
    return null;
}

// Apakah petak (row, col) diserang oleh bidak berwarna byColor?
function isSquareAttacked(row, col, byColor) {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            const p = board[r][c];
            if (!p || p.color !== byColor) continue;

            if (p.type === 'peasant') {
                // pion menyerang DIAGONAL depan saja (bukan gerak majunya)
                const dir = p.color === 'white' ? -1 : 1;
                if (row === r + dir && (col === c - 1 || col === c + 1)) return true;
            } else {
                // king sengaja lewat stepMoves (bukan getPseudoMoves) agar nanti
                // castling tidak menyebabkan rekursi tak berujung
                const moves = p.type === 'king'
                    ? stepMoves(r, c, p.color, KING_OFFSETS)
                    : getPseudoMoves(r, c);
                if (moves.some(m => m.row === row && m.col === col)) return true;
            }
        }
    }
    return false;
}

function isInCheck(color) {
    const king = findKing(color);
    return king !== null && isSquareAttacked(king.row, king.col, opponent(color));
}

// Simulasikan langkah di papan, cek raja sendiri, lalu KEMBALIKAN papan
function isMoveLegal(from, to) {
    const piece = board[from.row][from.col];
    const target = board[to.row][to.col];

    // pion bergerak diagonal ke petak kosong = en passant
    const isEnPassant = piece.type === 'peasant' && from.col !== to.col && !target;
    const victim = isEnPassant ? board[from.row][to.col] : null;

    board[to.row][to.col] = piece;
    board[from.row][from.col] = null;
    if (isEnPassant) board[from.row][to.col] = null;

    const inCheck = isInCheck(piece.color);

    board[from.row][from.col] = piece;
    board[to.row][to.col] = target;
    if (isEnPassant) board[from.row][to.col] = victim;

    return !inCheck;
}

function getLegalMoves(row, col) {
    return getPseudoMoves(row, col).filter(m => isMoveLegal({ row, col }, m));
}

function hasAnyLegalMove(color) {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            const p = board[r][c];
            if (p && p.color === color && getLegalMoves(r, c).length > 0) {
                return true;
            }
        }
    }
    return false;
}

// Dipanggil SETELAH giliran berganti: menilai pemain yang AKAN jalan
function evaluateStatus() {
    const inCheck = isInCheck(game.turn);
    const hasMove = hasAnyLegalMove(game.turn);

    if (inCheck && !hasMove) {
        game.status = 'Checkmate';
    } else if (inCheck) {
        game.status = 'Check';
    } else if (!hasMove) {
        game.status = 'Stalemate';
    } else {
        game.status = 'Playing';
    }
}

function renderBoard() {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? LIGHT_COLOR : DARK_COLOR
            ctx.fillRect(c * CELL_SIZE, r * CELL_SIZE, CELL_SIZE, CELL_SIZE);
        }
    }
}

function renderPieces() {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            drawPiece(ctx, board[r][c], c, r, CELL_SIZE);
        }
    }
}

// Highlight petak terpilih + penanda langkah valid (hanya BACA state)
function renderHighlights() {
    ctx.save();

    if (game.status === 'Check' || game.status === 'Checkmate') {
        const king = findKing(game.turn);
        if (king) {
            ctx.fillStyle = 'rgba(220, 38, 38, 0.6)';
            ctx.fillRect(king.col * CELL_SIZE, king.row * CELL_SIZE, CELL_SIZE, CELL_SIZE);
        }
    }

    if (game.selected) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.fillRect(game.selected.col * CELL_SIZE, game.selected.row * CELL_SIZE, CELL_SIZE, CELL_SIZE);
    }

    for (const m of game.validMoves) {
        const x = m.col * CELL_SIZE;
        const y = m.row * CELL_SIZE;

        if (board[m.row][m.col]) {
            // petak berisi lawan -> bingkai merah (bisa ditangkap)
            ctx.strokeStyle = 'rgba(220, 38, 38, 0.85)';
            ctx.lineWidth = 5;
            ctx.strokeRect(x + 3, y + 3, CELL_SIZE - 6, CELL_SIZE - 6);
        } else {
            // petak kosong -> titik hijau
            ctx.fillStyle = 'rgba(22, 101, 52, 0.55)';
            ctx.beginPath();
            ctx.arc(x + CELL_SIZE / 2, y + CELL_SIZE / 2, 12, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    ctx.restore();
}

function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    renderBoard();
    renderHighlights();
    renderPieces();
}

function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
}

function renderCaptured(container, types, color) {
    container.innerHTML = '';
    for (const type of types) {
        const mini = document.createElement('canvas');
        mini.width = CAPTURED_SIZE;
        mini.height = CAPTURED_SIZE;
        drawPiece(mini.getContext('2d'), { type, color }, 0, 0, CAPTURED_SIZE);
        container.appendChild(mini);
    }
}

function updateGameOver() {
    const finished = game.status === 'Checkmate' || game.status === 'Stalemate';

    if (!finished || gameOverDismissed) {
        gameOverOverlay.classList.add('hidden');
        return;
    }

    if (game.status === 'Checkmate') {
        gameOverTitle.textContent = 'Skakmat!';
        gameOverMessage.textContent = capitalize(opponent(game.turn)) + ' menang';
    } else {
        gameOverTitle.textContent = 'Remis!';
        gameOverMessage.textContent = 'Stalemate: tidak ada langkah legal, permainan seri';
    }
    gameOverOverlay.classList.remove('hidden');
}

function updatePanel() {
    turnText.textContent = capitalize(game.turn);
    statusText.textContent = game.status;
    renderCaptured(capByWhite, game.captured.white, 'black');
    renderCaptured(capByBlack, game.captured.black, 'white');
    updateGameOver();
}

function clearSelection() {
    game.selected = null;
    game.validMoves = [];
}

function switchTurn() {
    game.turn = opponent(game.turn);
}

function isPromotionSquare(piece, row) {
    if (piece.type !== 'peasant') return false;
    return (piece.color === 'white' && row === 0) || (piece.color === 'black' && row === ROWS - 1);
}

function showPromotion(color) {
    promotionOptions.innerHTML = '';
    for (const type of PROMOTION_TYPES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'promo-btn';
        btn.title = capitalize(type);

        const mini = document.createElement('canvas');
        mini.width = PROMOTION_SIZE;
        mini.height = PROMOTION_SIZE;
        drawPiece(mini.getContext('2d'), { type, color }, 0, 0, PROMOTION_SIZE);

        btn.appendChild(mini);
        btn.addEventListener('click', () => promotePawn(type));
        promotionOptions.appendChild(btn);
    }
    promotionOverlay.classList.remove('hidden');
}

function promotePawn(type) {
    const { row, col } = game.promotionPending;
    board[row][col].type = type;
    game.promotionPending = null;
    promotionOverlay.classList.add('hidden');

    switchTurn();
    evaluateStatus();
    updatePanel();
    render();
}

function movePiece(from, to) {
    const piece = board[from.row][from.col];
    const target = board[to.row][to.col];

    const isEnPassant = piece.type === 'peasant' && from.col !== to.col && !target;

    if (target) {
        game.captured[piece.color].push(target.type);
    }

    if (isEnPassant) {
        const victim = board[from.row][to.col];
        game.captured[piece.color].push(victim.type);
        board[from.row][to.col] = null;
    }

    board[to.row][to.col] = piece;
    board[from.row][from.col] = null;
    piece.hasMoved = true;

    // rokade: raja bergeser 2 kolom -> benteng melompat ke sisi seberang raja
    if (piece.type === 'king' && Math.abs(to.col - from.col) === 2) {
        const rookFromCol = to.col > from.col ? 7 : 0;
        const rookToCol = to.col > from.col ? to.col - 1 : to.col + 1;
        const rook = board[from.row][rookFromCol];
        board[from.row][rookToCol] = rook;
        board[from.row][rookFromCol] = null;
        rook.hasMoved = true;
    }

    // target en passant hanya berlaku SATU giliran
    game.enPassantTarget = null;
    if (piece.type === 'peasant' && Math.abs(to.row - from.row) === 2) {
        game.enPassantTarget = { row: (from.row + to.row) / 2, col: from.col };
    }

    clearSelection();

    if (isPromotionSquare(piece, to.row)) {
        game.status = 'Promotion';
        game.promotionPending = { row: to.row, col: to.col };
        return;
    }

    switchTurn();
    evaluateStatus();
}

function handleBoardClick(row, col) {
    // input dikunci saat game selesai / sedang promosi
    if (game.status === 'Checkmate' || game.status === 'Stalemate' || game.status === 'Promotion') return;

    const piece = board[row][col];

    // 1. klik bidak milik giliran aktif -> pilih (atau batal jika diklik lagi)
    if (piece && piece.color === game.turn) {
        if (game.selected && game.selected.row === row && game.selected.col === col) {
            clearSelection();
        } else {
            game.selected = { row, col };
            game.validMoves = getLegalMoves(row, col);
        }
        return;
    }

    // 2. sudah ada bidak terpilih -> klik petak tujuan
    if (game.selected) {
        const isValid = game.validMoves.some(m => m.row === row && m.col === col);
        if (isValid) {
            // TAHAP 3: panggil movePiece(game.selected, { row, col }) di sini
            movePiece(game.selected, { row, col });
        } else {
            clearSelection();
        }
    }
}

resetBtn.addEventListener('click', resetGame);
playAgainBtn.addEventListener('click', resetGame);
viewBoardBtn.addEventListener('click', () => {
    gameOverDismissed = true;
    updateGameOver();
});

canvas.addEventListener('click', (e) => {
    const mouse = getMousePos(canvas, e);
    const col = Math.floor(mouse.x / CELL_SIZE);
    const row = Math.floor(mouse.y / CELL_SIZE);
    if (!isInsideBoard(row, col)) return;

    handleBoardClick(row, col);
    updatePanel();
    render();

    if (game.status === 'Promotion') {
        showPromotion(game.turn);
    }
});

resetGame();

// ===== TEMPLATE MENTOR: drawPiece (tidak diubah) =====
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