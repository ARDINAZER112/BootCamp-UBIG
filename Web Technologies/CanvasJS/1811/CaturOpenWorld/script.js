const canvas = document.getElementById('chessCanvas');
const ctx = canvas.getContext('2d');
canvas.width = 640;
canvas.height = 640;
const mini = document.getElementById('mini');
const mctx = mini.getContext('2d');

const turnText = document.getElementById('turnText');
const hpText = document.getElementById('hpText');
const xpText = document.getElementById('xpText');
const statusText = document.getElementById('statusText');
const resetBtn = document.getElementById('resetBtn');
const capByWhite = document.getElementById('captureByWhite');

const MAP = 48, VIEW = 10, TILE = 64, CAPTURED_SIZE = 500;
const GRASS = 0, FOREST = 1, WATER = 2, MOUNTAIN = 3, SAND = 4;
const TERRAIN_COLOR = ['#4a7c3a', '#2f5d2a', '#2b6cb0', '#6b7280', '#d9c27a'];
const LEVELS = ['peasant', 'knight', 'bishop', 'rook', 'queen', 'king'];
const XP_VALUE = { peasant: 1, knight: 2, bishop: 3, rook: 4, queen: 6, king: 0 };
const AGGRO = 7;
const WEAPONS = {
    sword: { icon: '⚔️', name: 'Pedang', key: '1', desc: 'Tebas semua musuh di 8 petak sekitarmu.' },
    bow: { icon: '🏹', name: 'Busur', key: '2', desc: 'Tembak musuh lurus 4 arah, jarak maks 5.' },
    bomb: { icon: '💣', name: 'Bom', key: '3', desc: 'Ledakkan area 3x3, target maks 3 petak.' },
    shield: { icon: '🛡️', name: 'Perisai', key: '4', desc: 'Menahan 1 serangan musuh.' },
    freeze: { icon: '❄️', name: 'Tongkat Beku', key: '5', desc: 'Bekukan musuh dalam 5 petak selama 3 giliran.' },
};

const KNIGHT_OFFSETS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const QUEEN_DIRS = [...ROOK_DIRS, ...BISHOP_DIRS];

let map = [], enemies = [], items = new Set(), chests = new Set(), player, minimapBg;
const game = { status: 'Menjelajah', selected: null, validMoves: [], kills: [], weapon: null, targets: [], hint: '' };

function rng(seed) {
    return () => {
        seed |= 0; seed = seed + 0x6D2B79F5 | 0;
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}

function isInsideBoard(r, c) { return r >= 0 && r < MAP && c >= 0 && c < MAP; }
function blocked(r, c) { return !isInsideBoard(r, c) || map[r][c] === WATER || map[r][c] === MOUNTAIN; }
function pieceAt(r, c) {
    if (player.row === r && player.col === c) return player;
    return enemies.find(e => e.row === r && e.col === c) || null;
}
function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

function genMap(R) {
    const ph = Array.from({ length: 6 }, () => R() * 6.28);
    map = Array.from({ length: MAP }, (_, r) => Array.from({ length: MAP }, (_, c) => {
        const h = Math.sin(c * .21 + ph[0]) + Math.sin(r * .17 + ph[1]) + Math.sin((r + c) * .11 + ph[2]) + Math.sin((c - r) * .13 + ph[3]) + (R() - .5) * .5;
        const m = Math.sin(c * .31 + ph[4]) * Math.sin(r * .29 + ph[5]);
        if (h < -1.6) return WATER;
        if (h < -1.3) return SAND;
        if (m > .85) return MOUNTAIN;
        return h > .9 ? FOREST : GRASS;
    }));
    for (const [cr, cc, rad] of [[40, 40, 3], [4, 4, 3]])
        for (let r = cr - rad; r <= cr + rad; r++)
            for (let c = cc - rad; c <= cc + rad; c++) if (isInsideBoard(r, c)) map[r][c] = GRASS;
}

function spawn(R) {
    enemies = [{ type: 'king', color: 'black', row: 4, col: 4, boss: true }];
    for (const [r, c] of [[3, 5], [5, 3], [5, 5]]) enemies.push({ type: 'queen', color: 'black', row: r, col: c });
    let tries = 0;
    while (enemies.length < 70 && tries++ < 2000) {
        const r = Math.floor(R() * MAP), c = Math.floor(R() * MAP);
        const d = Math.max(Math.abs(r - 40), Math.abs(c - 40));
        if (blocked(r, c) || d < 7 || pieceAt(r, c)) continue;
        const pool = d < 14 ? ['peasant', 'peasant', 'knight'] : d < 26 ? ['knight', 'bishop', 'rook'] : ['rook', 'bishop', 'queen'];
        enemies.push({ type: pool[Math.floor(R() * pool.length)], color: 'black', row: r, col: c });
    }
    items = new Set();
    while (items.size < 30) {
        const r = Math.floor(R() * MAP), c = Math.floor(R() * MAP);
        if (!blocked(r, c) && !pieceAt(r, c)) items.add(r * MAP + c);
    }
    chests = new Set();
    while (chests.size < 28) {
        const r = Math.floor(R() * MAP), c = Math.floor(R() * MAP);
        if (!blocked(r, c) && !pieceAt(r, c) && !items.has(r * MAP + c)) chests.add(r * MAP + c);
    }
}

function buildMinimapBg() {
    minimapBg = document.createElement('canvas');
    minimapBg.width = minimapBg.height = MAP * 4;
    const g = minimapBg.getContext('2d');
    for (let r = 0; r < MAP; r++) for (let c = 0; c < MAP; c++) {
        g.fillStyle = TERRAIN_COLOR[map[r][c]];
        g.fillRect(c * 4, r * 4, 4, 4);
    }
}

function resetGame() {
    const R = rng(Math.floor(Math.random() * 1e9));
    player = { type: 'peasant', color: 'white', row: 40, col: 40, hp: 3, maxHp: 3, xp: 0, level: 1, shield: 0, inv: { sword: 3, bow: 5, bomb: 1, shield: 0, freeze: 1 } };
    genMap(R);
    spawn(R);
    buildMinimapBg();
    game.status = 'Menjelajah';
    game.selected = null; game.validMoves = []; game.kills = []; game.weapon = null; game.targets = []; game.hint = '';
    updatePanel();
    render();
}

function slideMoves(p, dirs) {
    const moves = [];
    for (const [dr, dc] of dirs) {
        let r = p.row + dr, c = p.col + dc;
        while (!blocked(r, c)) {
            const o = pieceAt(r, c);
            if (!o) moves.push({ row: r, col: c });
            else { if (o.color !== p.color) moves.push({ row: r, col: c }); break; }
            r += dr; c += dc;
        }
    }
    return moves;
}

function stepMoves(p, offsets) {
    const moves = [];
    for (const [dr, dc] of offsets) {
        const r = p.row + dr, c = p.col + dc;
        if (blocked(r, c)) continue;
        const o = pieceAt(r, c);
        if (!o || o.color !== p.color) moves.push({ row: r, col: c });
    }
    return moves;
}

function movesFor(p) {
    switch (p.type) {
        case 'peasant': return stepMoves(p, ROOK_DIRS);
        case 'rook': return slideMoves(p, ROOK_DIRS);
        case 'bishop': return slideMoves(p, BISHOP_DIRS);
        case 'queen': return slideMoves(p, QUEEN_DIRS);
        case 'knight': return stepMoves(p, KNIGHT_OFFSETS);
        case 'king': return stepMoves(p, QUEEN_DIRS);
        default: return [];
    }
}

function xpNeeded() { return player.level * 4; }

function gainXp(n) {
    player.xp += n;
    while (player.level < LEVELS.length && player.xp >= xpNeeded()) {
        player.xp -= xpNeeded();
        player.level++;
        player.type = LEVELS[player.level - 1];
        player.maxHp++; player.hp = player.maxHp;
        if (player.level === LEVELS.length) { player.xp = 0; break; }
    }
}

function movePlayer(to) {
    const target = pieceAt(to.row, to.col);
    if (target) killEnemy(target);
    player.row = to.row; player.col = to.col;
    const key = to.row * MAP + to.col;
    if (items.has(key)) { items.delete(key); player.hp = Math.min(player.maxHp, player.hp + 1); }
    if (chests.has(key)) {
        chests.delete(key);
        const id = ['sword', 'bow', 'bow', 'bomb', 'shield', 'freeze'][Math.floor(Math.random() * 6)];
        const n = id === 'bow' ? 3 + Math.floor(Math.random() * 3) : id === 'sword' ? 3 : 1 + Math.floor(Math.random() * 2);
        player.inv[id] += n;
        game.hint = `Peti terbuka: +${n} ${WEAPONS[id].icon} ${WEAPONS[id].name}`;
    }
    game.selected = null; game.validMoves = [];
    if (game.status === 'Menjelajah') enemiesTurn();
}

function enemiesTurn() {
    for (const e of enemies) {
        if (e.frozen > 0) { e.frozen--; continue; }
        const dist = Math.max(Math.abs(e.row - player.row), Math.abs(e.col - player.col));
        if (dist > AGGRO || e.boss && dist > 4) continue;
        const moves = movesFor(e);
        if (moves.some(m => m.row === player.row && m.col === player.col)) {
            if (player.shield > 0) player.shield--; else player.hp--;
            if (player.hp <= 0) { game.status = 'Game Over'; return; }
            continue;
        }
        let best = null, bestD = Infinity;
        for (const m of moves) {
            if (m.row === player.row && m.col === player.col) continue;
            const d = Math.abs(m.row - player.row) + Math.abs(m.col - player.col) + Math.random() * 0.5;
            if (d < bestD) { bestD = d; best = m; }
        }
        const cur = Math.abs(e.row - player.row) + Math.abs(e.col - player.col);
        if (best && bestD < cur) { e.row = best.row; e.col = best.col; }
    }
}

function handleBoardClick(row, col) {
    if (game.status !== 'Menjelajah') return;
    game.hint = '';
    if (game.weapon) {
        if (game.targets.some(t => t.row === row && t.col === col)) fire(row, col);
        else { game.weapon = null; game.targets = []; }
        return;
    }
    if (player.row === row && player.col === col) {
        game.selected = game.selected ? null : { row, col };
        game.validMoves = game.selected ? movesFor(player) : [];
        return;
    }
    if (game.selected && game.validMoves.some(m => m.row === row && m.col === col)) {
        movePlayer({ row, col });
    } else {
        game.selected = null; game.validMoves = [];
    }
}

function camOrigin() {
    const clamp = (v) => Math.max(0, Math.min(MAP - VIEW, v));
    return { r: clamp(player.row - VIEW / 2), c: clamp(player.col - VIEW / 2) };
}

function renderWorld(cam) {
    for (let r = 0; r < VIEW; r++) for (let c = 0; c < VIEW; c++) {
        const wr = cam.r + r, wc = cam.c + c, t = map[wr][wc];
        const x = c * TILE, y = r * TILE;
        ctx.fillStyle = TERRAIN_COLOR[t];
        ctx.fillRect(x, y, TILE, TILE);
        ctx.strokeStyle = 'rgba(0,0,0,0.08)';
        ctx.strokeRect(x, y, TILE, TILE);
        if (t === FOREST) {
            ctx.fillStyle = '#1f4a1d';
            ctx.beginPath(); ctx.arc(x + TILE / 2, y + TILE / 2, TILE * 0.3, 0, Math.PI * 2); ctx.fill();
        } else if (t === MOUNTAIN) {
            ctx.fillStyle = '#9ca3af';
            ctx.beginPath(); ctx.moveTo(x + 6, y + TILE - 8); ctx.lineTo(x + TILE / 2, y + 8); ctx.lineTo(x + TILE - 6, y + TILE - 8); ctx.closePath(); ctx.fill();
        } else if (t === WATER) {
            ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(x + 10, y + 26); ctx.quadraticCurveTo(x + 22, y + 16, x + 34, y + 26); ctx.stroke();
        }
        if (items.has(wr * MAP + wc)) {
            ctx.fillStyle = '#ef4444'; ctx.font = '28px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('♥', x + TILE / 2, y + TILE / 2);
        }
        if (chests.has(wr * MAP + wc)) {
            ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('📦', x + TILE / 2, y + TILE / 2);
        }
    }
}

function renderHighlights(cam) {
    ctx.save();
    if (game.selected) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.fillRect((player.col - cam.c) * TILE, (player.row - cam.r) * TILE, TILE, TILE);
    }
    for (const m of game.validMoves) {
        const x = (m.col - cam.c) * TILE, y = (m.row - cam.r) * TILE;
        if (x < 0 || y < 0 || x >= VIEW * TILE || y >= VIEW * TILE) continue;
        if (pieceAt(m.row, m.col)) {
            ctx.strokeStyle = 'rgba(220, 38, 38, 0.9)'; ctx.lineWidth = 5;
            ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
        } else {
            ctx.fillStyle = 'rgba(250, 250, 250, 0.6)';
            ctx.beginPath(); ctx.arc(x + TILE / 2, y + TILE / 2, TILE / 6, 0, Math.PI * 2); ctx.fill();
        }
    }
    for (const t of game.targets) {
        const x = (t.col - cam.c) * TILE, y = (t.row - cam.r) * TILE;
        if (x < 0 || y < 0 || x >= VIEW * TILE || y >= VIEW * TILE) continue;
        ctx.fillStyle = 'rgba(249, 115, 22, 0.45)';
        ctx.fillRect(x, y, TILE, TILE);
        ctx.strokeStyle = '#f97316'; ctx.lineWidth = 4;
        ctx.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
    }
    ctx.restore();
}

function renderMinimap(cam) {
    mctx.drawImage(minimapBg, 0, 0);
    for (const e of enemies) {
        mctx.fillStyle = e.boss ? '#fbbf24' : '#111827';
        mctx.fillRect(e.col * 4, e.row * 4, e.boss ? 6 : 4, e.boss ? 6 : 4);
    }
    mctx.fillStyle = '#fff';
    mctx.fillRect(player.col * 4 - 1, player.row * 4 - 1, 6, 6);
    mctx.strokeStyle = '#fff'; mctx.lineWidth = 1;
    mctx.strokeRect(cam.c * 4, cam.r * 4, VIEW * 4, VIEW * 4);
}

function render() {
    const cam = camOrigin();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    renderWorld(cam);
    renderHighlights(cam);
    for (const e of enemies) {
        const c = e.col - cam.c, r = e.row - cam.r;
        if (c >= 0 && c < VIEW && r >= 0 && r < VIEW) {
            drawPiece(ctx, e, c, r, TILE);
            if (e.frozen > 0) { ctx.fillStyle = 'rgba(96, 165, 250, 0.5)'; ctx.fillRect(c * TILE, r * TILE, TILE, TILE); }
            if (e.boss) { ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3; ctx.strokeRect(c * TILE + 2, r * TILE + 2, TILE - 4, TILE - 4); }
        }
    }
    drawPiece(ctx, player, player.col - cam.c, player.row - cam.r, TILE);
    if (player.shield > 0) {
        ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc((player.col - cam.c + 0.5) * TILE, (player.row - cam.r + 0.5) * TILE, TILE * 0.45, 0, Math.PI * 2); ctx.stroke();
    }
    renderMinimap(cam);
}

function renderCaptured(container, captured, color) {
    container.innerHTML = '';
    for (const type of captured) {
        const m = document.createElement('canvas');
        m.width = CAPTURED_SIZE; m.height = CAPTURED_SIZE;
        drawPiece(m.getContext('2d'), { type, color }, 0, 0, CAPTURED_SIZE);
        container.appendChild(m);
    }
}

function updatePanel() {
    turnText.textContent = `Lv ${player.level} · ${capitalize(player.type)}`;
    hpText.textContent = '♥'.repeat(Math.max(0, player.hp)) + '♡'.repeat(Math.max(0, player.maxHp - player.hp)) + (player.shield ? ' 🛡×' + player.shield : '');
    xpText.textContent = player.level >= LEVELS.length ? 'MAX' : `${player.xp}/${xpNeeded()}`;
    statusText.textContent = game.status;
    renderWeapons();
    renderCaptured(capByWhite, game.kills.slice(-12), 'black');
    if (game.status !== 'Menjelajah') {
        document.getElementById('overlayTitle').textContent = game.status === 'Menang' ? 'Raja Hitam Tumbang!' : 'Game Over';
        document.getElementById('overlay').classList.remove('hidden');
    } else document.getElementById('overlay').classList.add('hidden');
}

function killEnemy(e) {
    enemies.splice(enemies.indexOf(e), 1);
    game.kills.push(e.type);
    gainXp(XP_VALUE[e.type]);
    if (e.boss) game.status = 'Menang';
}

function endTurn() {
    if (game.status === 'Menjelajah') enemiesTurn();
}

function bowTargets() {
    const t = [];
    for (const [dr, dc] of ROOK_DIRS) {
        for (let i = 1; i <= 5; i++) {
            const r = player.row + dr * i, c = player.col + dc * i;
            if (blocked(r, c)) break;
            if (pieceAt(r, c)) { t.push({ row: r, col: c }); break; }
        }
    }
    return t;
}

function bombTargets() {
    const t = [];
    for (let dr = -3; dr <= 3; dr++) for (let dc = -3; dc <= 3; dc++) {
        const r = player.row + dr, c = player.col + dc;
        if ((dr || dc) && !blocked(r, c)) t.push({ row: r, col: c });
    }
    return t;
}

function useWeapon(id) {
    if (game.status !== 'Menjelajah') return;
    const wasActive = game.weapon === id;
    game.weapon = null; game.targets = []; game.hint = '';
    if (wasActive || !player.inv[id]) return;
    game.selected = null; game.validMoves = [];
    if (id === 'bow' || id === 'bomb') {
        game.weapon = id;
        game.targets = id === 'bow' ? bowTargets() : bombTargets();
        if (id === 'bow' && !game.targets.length) { game.weapon = null; game.hint = 'Tidak ada musuh dalam jangkauan.'; }
        return;
    }
    if (id === 'sword') {
        const hit = enemies.filter(e => Math.max(Math.abs(e.row - player.row), Math.abs(e.col - player.col)) === 1);
        if (!hit.length) { game.hint = 'Tidak ada musuh di sekitarmu.'; return; }
        hit.forEach(e => killEnemy(e));
    } else if (id === 'shield') {
        player.shield++;
    } else if (id === 'freeze') {
        enemies.forEach(e => {
            if (Math.max(Math.abs(e.row - player.row), Math.abs(e.col - player.col)) <= 5) e.frozen = 3;
        });
    }
    player.inv[id]--;
    endTurn();
}

function fire(row, col) {
    const id = game.weapon;
    if (id === 'bow') {
        const e = pieceAt(row, col);
        if (e && e !== player) killEnemy(e);
    } else {
        enemies.filter(e => Math.abs(e.row - row) <= 1 && Math.abs(e.col - col) <= 1).forEach(e => killEnemy(e));
    }
    player.inv[id]--;
    game.weapon = null; game.targets = [];
    endTurn();
}

function renderWeapons() {
    const box = document.getElementById('weapons');
    box.innerHTML = '';
    for (const [id, w] of Object.entries(WEAPONS)) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'wbtn' + (game.weapon === id ? ' active' : '');
        b.disabled = !player.inv[id];
        b.title = w.desc;
        b.textContent = `${w.icon} ${w.name} ×${player.inv[id]} [${w.key}]`;
        b.addEventListener('click', () => { useWeapon(id); updatePanel(); render(); });
        box.appendChild(b);
    }
    document.getElementById('hint').textContent = game.weapon ? 'Klik target yang disorot. ' + WEAPONS[game.weapon].desc : game.hint;
}

document.addEventListener('keydown', (e) => {
    const ids = Object.keys(WEAPONS);
    if (e.key >= '1' && e.key <= String(ids.length)) useWeapon(ids[+e.key - 1]);
    else if (e.key === 'Escape') { game.weapon = null; game.targets = []; }
    else return;
    updatePanel();
    render();
});

resetBtn.addEventListener('click', resetGame);
document.getElementById('overlayBtn').addEventListener('click', resetGame);

canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    const cam = camOrigin();
    const col = cam.c + Math.floor(x / TILE), row = cam.r + Math.floor(y / TILE);
    if (!isInsideBoard(row, col)) return;
    handleBoardClick(row, col);
    updatePanel();
    render();
});

resetGame();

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