// ===== Konfigurasi =====
const ROWS = 10;
const COLS = 10;
const CELL_SIZE = 50;
const TICK_MS = 60;
const WALL_DENSITY = 0.28;

const START = { row: 1, col: 1 };
const END = { row: 8, col: 8 };

const COLORS = {
    empty: 'black',
    wall: 'yellow',
    visited: 'gray',
    path: 'white',
    start: 'cyan',
    end: 'purple',
    gridLine: 'gray',
};

const IMAGES = {
    start: './img/sawit.jpeg',
    end: './img/lahan.jpeg',
};

for (const key in IMAGES) {
    const img = new Image();
    img.onload = () => renderCanvas();
    img.onerror = () => console.error('Image failed to loaded', IMAGES[key]);
    img.src = IMAGES[key];
    IMAGES[key] = img;
}

// ===== Elemen DOM =====
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const btnStart = document.getElementById('btnStart');
const btnStep = document.getElementById('btnStep');
const btnRandom = document.getElementById('btnRandom');
const btnReset = document.getElementById('btnReset');
const statQueue = document.getElementById('statQueue');
const statVisited = document.getElementById('statVisited');
const statStatus = document.getElementById('statStatus');

// ===== State =====
let grid = createEmptyGrid();
let search = null;
let timer = null;

function createEmptyGrid() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

const keyOf = (row, col) => `${row},${col}`;
const isSame = (a, b) => a.row === b.row && a.col === b.col;

// ===== Logika inti BFS =====
function getNeighbors(row, col, grid) {
    const neighbors = [];
    const directions = [
        { r: -1, c: 0 }, // Atas
        { r: 1, c: 0 },  // Bawah
        { r: 0, c: -1 }, // Kiri
        { r: 0, c: 1 },  // Kanan
    ];
    for (const d of directions) {
        const nr = row + d.r;
        const nc = col + d.c;
        if (nr >= 0 && nr < grid.length && nc >= 0 && nc < grid[0].length && grid[nr][nc] === 0) {
            neighbors.push({ row: nr, col: nc });
        }
    }
    return neighbors;
}

// Versi instan (tanpa animasi), dipakai untuk uji di console
function findShortestPath(grid, start, end) {
    const queue = [start];
    const visited = new Set([keyOf(start.row, start.col)]);
    const parent = {};
    let pathFound = false;

    while (queue.length > 0) {
        const current = queue.shift();
        if (isSame(current, end)) { pathFound = true; break; }
        for (const n of getNeighbors(current.row, current.col, grid)) {
            const key = keyOf(n.row, n.col);
            if (!visited.has(key)) {
                visited.add(key);
                parent[key] = current;
                queue.push(n);
            }
        }
    }
    return pathFound ? buildPath(parent, end) : [];
}

function buildPath(parent, end) {
    const path = [];
    let node = end;
    while (node) {
        path.push(node);
        node = parent[keyOf(node.row, node.col)];
    }
    return path.reverse();
}

// ===== BFS bertahap (satu iterasi per tick/klik) =====
function initSearch() {
    search = {
        queue: [START],
        visited: new Set([keyOf(START.row, START.col)]),
        parent: {},
        current: null,
        path: [],
        done: false,
        found: false,
    };
}

function stepBFS() {
    if (!search) initSearch();
    if (search.done) return;

    if (search.queue.length === 0) {
        finish(false);
        return;
    }

    const current = search.queue.shift();
    search.current = current;

    if (isSame(current, END)) {
        search.path = buildPath(search.parent, END);
        finish(true);
        return;
    }

    for (const n of getNeighbors(current.row, current.col, grid)) {
        const key = keyOf(n.row, n.col);
        if (!search.visited.has(key)) {
            search.visited.add(key);
            search.parent[key] = current;
            search.queue.push(n);
        }
    }
    updateUI();
    renderCanvas();
}

function finish(found) {
    search.done = true;
    search.found = found;
    stopTimer();
    updateUI();
    renderCanvas();
}

// ===== Timer animasi =====
function startTimer() {
    if (timer) return;
    timer = setInterval(stepBFS, TICK_MS);
}

function stopTimer() {
    clearInterval(timer);
    timer = null;
}

// ===== Rendering =====
function cellColor(row, col) {
    if (isSame({ row, col }, START)) return COLORS.start;
    if (isSame({ row, col }, END)) return COLORS.end;
    if (grid[row][col] === 1) return COLORS.wall;
    if (search) {
        if (search.path.some(p => p.row === row && p.col === col)) return COLORS.path;
        if (search.visited.has(keyOf(row, col))) return COLORS.visited;
    }
    return COLORS.empty;
}

function drawImg(img, row, col) {
    if (img.complete && img.naturalWidth) {
        ctx.drawImage(img, col * CELL_SIZE, row * CELL_SIZE, CELL_SIZE, CELL_SIZE);
    }
}

function renderCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            ctx.fillStyle = cellColor(row, col);
            ctx.fillRect(col * CELL_SIZE, row * CELL_SIZE, CELL_SIZE, CELL_SIZE);
            if (isSame({ row, col }, START)) drawImg(IMAGES.start, row, col)
            if (isSame({ row, col }, END)) drawImg(IMAGES.end, row, col)
            ctx.strokeStyle = COLORS.gridLine;
            ctx.strokeRect(col * CELL_SIZE, row * CELL_SIZE, CELL_SIZE, CELL_SIZE);
        }
    }

    if (search && search.current && !search.done) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.strokeRect(search.current.col * CELL_SIZE + 2, search.current.row * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4);
        ctx.lineWidth = 1;
    }

    if (search && search.path.length > 1) {
        ctx.beginPath();
        search.path.forEach((p, i) => {
            const x = p.col * CELL_SIZE + CELL_SIZE / 2;
            const y = p.row * CELL_SIZE + CELL_SIZE / 2;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.lineWidth = 1;
    }
}

function updateUI() {
    statQueue.textContent = search ? search.queue.length : 0;
    statVisited.textContent = search ? search.visited.size : 0;

    let status = 'Siap';
    if (search) {
        if (search.done) {
            status = search.found ? `Jalur ditemukan (${search.path.length - 1} langkah)` : 'Tidak ada jalur';
        } else {
            status = 'Mencari...';
        }
    }
    statStatus.textContent = status;

    const finished = search && search.done;
    btnStart.disabled = !!timer || finished;
    btnStep.disabled = !!timer || finished;
}

// ===== Aksi tombol =====
function resetSearch() {
    stopTimer();
    search = null;
    updateUI();
    renderCanvas();
}

btnStart.addEventListener('click', () => {
    if (!search) initSearch();
    startTimer();
    updateUI();
});

btnStep.addEventListener('click', stepBFS);

btnReset.addEventListener('click', () => {
    grid = createEmptyGrid();
    resetSearch();
});

btnRandom.addEventListener('click', () => {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            grid[r][c] = Math.random() < WALL_DENSITY ? 1 : 0;
        }
    }
    grid[START.row][START.col] = 0;
    grid[END.row][END.col] = 0;
    resetSearch();
});

// ===== Klik canvas: tambah/hapus tembok =====
canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    const col = Math.floor(x / CELL_SIZE);
    const row = Math.floor(y / CELL_SIZE);

    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return;
    if (isSame({ row, col }, START) || isSame({ row, col }, END)) return;

    grid[row][col] = grid[row][col] === 0 ? 1 : 0;
    resetSearch();
});

// ===== Uji console (Tugas 2.3) =====
const testGrid = [
    [0, 0, 1, 0],
    [0, 1, 0, 0],
    [0, 0, 0, 1],
    [1, 0, 0, 0],
];
console.log('Hasil Traversal BFS:', findShortestPath(testGrid, { row: 0, col: 0 }, { row: 2, col: 2 }));

// ===== Mulai =====
updateUI();
renderCanvas();
