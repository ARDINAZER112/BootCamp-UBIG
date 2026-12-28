// ===============================
// LOGIKA GAME (tidak ada di render)
// ===============================
function inBounds(row, col) {
    return row >= 0 && row < SIZE && col >= 0 && col < SIZE;
}

function opponentOf(color) {
    return color === WHITE ? BLACK : WHITE;
}

function colorName(color) {
    return color === WHITE ? "Putih" : "Hitam";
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
            moves.push({ row: landR, col: landC, capture: { row: midR, col: midC } });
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
        showWinner(winner, "Semua bidak " + colorName(turn) + " telah habis.");
    } else if (!hasAnyMove(turn)) {
        gameOver = true;
        showWinner(winner, colorName(turn) + " tidak memiliki langkah yang sah.");
    }
}