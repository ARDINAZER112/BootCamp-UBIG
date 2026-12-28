
const COLS = 48;
const ROWS = 30;
const CELL = 20;
const TICKS_PER_SECOND = 10000;
const TICK_MS = 1000 / TICKS_PER_SECOND;
const START_LENGTH = 6;
const PELLET_SPAWN_TICKS = 10 * TICKS_PER_SECOND;
const PELLET_LIFETIME_TICKS = 20 * TICKS_PER_SECOND;
const PELLET_MIN = 10;
const PELLET_MAX = 99;
const REWIND_SECONDS = 5;
const MAX_HISTORY = REWIND_SECONDS * TICKS_PER_SECOND + 1;
const HIGHSCORE_KEY = "phytons_highscore";

const DIRS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
};
const OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };

const KEY_TO_DIR = {
    ArrowUp: "up", w: "up", W: "up",
    ArrowDown: "down", s: "down", S: "down",
    ArrowLeft: "left", a: "left", A: "left",
    ArrowRight: "right", d: "right", D: "right",
};

const $ = (id) => document.getElementById(id);
const screenInstructions = $("screen-instructions");
const screenGame = $("screen-game");
const nameInput = $("player-name");
const btnPlay = $("btn-play");
const btnRewind = $("btn-rewind");
const btnCancelRewind = $("btn-cancel-rewind");
const btnRestart = $("btn-restart");
const rewindPanel = $("rewind-panel");
const seeker = $("rewind-seeker");
const gameoverBox = $("gameover");
const hudName = $("hud-name");
const hudTime = $("hud-time");
const hudScore = $("hud-score");
const hudHighscore = $("hud-highscore");
const canvas = $("board");
const ctx = canvas.getContext("2d");

let state;
let history = [];
let timerId = null;
let isRewinding = false;
let isRunning = false;
let playerName = "";

function loadHighscore() {
    try {
        return parseInt(localStorage.getItem(HIGHSCORE_KEY), 10) || 0;
    } catch (e) {
        return 0;
    }
}

function saveHighscore(value) {
    try {
        localStorage.setItem(HIGHSCORE_KEY, String(value));
    } catch (e) {
    }
}

function createInitialState() {
    const headX = Math.floor(COLS / 2);
    const headY = Math.floor(ROWS / 2);
    const snake = [];
    for (let i = 0; i < START_LENGTH; i++) {
        snake.push({ x: headX - i, y: headY });
    }
    return {
        snake,
        dir: "right",
        nextDir: "right",
        pellets: [],
        tick: 0,
        nextSpawnTick: PELLET_SPAWN_TICKS,
    };
}

function cloneState(s) {
    return {
        snake: s.snake.map((p) => ({ x: p.x, y: p.y })),
        dir: s.dir,
        nextDir: s.nextDir,
        pellets: s.pellets.map((p) => ({ x: p.x, y: p.y, expireTick: p.expireTick })),
        tick: s.tick,
        nextSpawnTick: s.nextSpawnTick,
    };
}

function pushSnapshot() {
    history.push(cloneState(state));
    if (history.length > MAX_HISTORY) history.shift();
}

function isCellFree(x, y) {
    const onSnake = state.snake.some((p) => p.x === x && p.y === y);
    const onPellet = state.pellets.some((p) => p.x === x && p.y === y);
    return !onSnake && !onPellet;
}

function spawnPellet() {
    if (state.pellets.length >= PELLET_MAX) return;
    for (let attempt = 0; attempt < 500; attempt++) {
        const x = Math.floor(Math.random() * COLS);
        const y = Math.floor(Math.random() * ROWS);
        if (isCellFree(x, y)) {
            state.pellets.push({ x, y, expireTick: state.tick + PELLET_LIFETIME_TICKS });
            return;
        }
    }
}

function updatePellets() {
    state.pellets = state.pellets.filter((p) => p.expireTick > state.tick);

    if (state.tick >= state.nextSpawnTick) {
        spawnPellet();
        state.nextSpawnTick += PELLET_SPAWN_TICKS;
    }
    while (state.pellets.length < PELLET_MIN) {
        const before = state.pellets.length;
        spawnPellet();
        if (state.pellets.length === before) break;
    }
}

function gameTick() {
    state.dir = state.nextDir;
    const d = DIRS[state.dir];

    const head = state.snake[0];
    const newHead = {
        x: (head.x + d.x + COLS) % COLS,
        y: (head.y + d.y + ROWS) % ROWS,
    };

    const eatenIndex = state.pellets.findIndex((p) => p.x === newHead.x && p.y === newHead.y);
    const willGrow = eatenIndex !== -1;

    const bodyToCheck = willGrow ? state.snake : state.snake.slice(0, -1);
    const hitSelf = bodyToCheck.some((p) => p.x === newHead.x && p.y === newHead.y);
    if (hitSelf) {
        endGame();
        return;
    }

    state.snake.unshift(newHead);
    if (willGrow) {
        state.pellets.splice(eatenIndex, 1);
    } else {
        state.snake.pop();
    }

    state.tick++;
    updatePellets();
    pushSnapshot();
    draw(state);
    updateHud(state);
}

function draw(s) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#facc15";
    s.pellets.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x * CELL + CELL / 2, p.y * CELL + CELL / 2, CELL / 2 - 3, 0, Math.PI * 2);
        ctx.fill();
    });

    s.snake.forEach((p, i) => {
        ctx.fillStyle = i === 0 ? "#86efac" : "#22c55e";
        ctx.fillRect(p.x * CELL + 1, p.y * CELL + 1, CELL - 2, CELL - 2);
    });
}

function formatTime(tick) {
    const totalSeconds = Math.floor(tick / TICKS_PER_SECOND);
    const mm = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const ss = String(totalSeconds % 60).padStart(2, "0");
    return `${mm}:${ss}`;
}

function updateHud(s) {
    hudTime.textContent = formatTime(s.tick);
    hudScore.textContent = s.snake.length;
}

function startLoop() {
    stopLoop();
    timerId = setInterval(gameTick, TICK_MS);
    isRunning = true;
}

function stopLoop() {
    clearInterval(timerId);
    timerId = null;
    isRunning = false;
}

function resetGame() {
    state = createInitialState();
    history = [];
    isRewinding = false;
    rewindPanel.classList.add("screen--hidden");
    btnRewind.disabled = false;
    for (let i = 0; i < PELLET_MIN; i++) spawnPellet();
    pushSnapshot();
    draw(state);
    updateHud(state);
    hudHighscore.textContent = loadHighscore();
}

function startGame() {
    playerName = nameInput.value.trim();
    if (!playerName) return;
    hudName.textContent = playerName;
    screenInstructions.classList.add("screen--hidden");
    screenGame.classList.remove("screen--hidden");
    gameoverBox.classList.add("screen--hidden");
    resetGame();
    startLoop();
}

function endGame() {
    stopLoop();
    const score = state.snake.length;
    let high = loadHighscore();
    if (score > high) {
        high = score;
        saveHighscore(high);
    }
    hudHighscore.textContent = high;
    $("final-score").textContent = score;
    $("final-highscore").textContent = high;
    gameoverBox.classList.remove("screen--hidden");
    btnRestart.focus();
}

function snapshotForSeeker() {
    const stepsBack = parseInt(seeker.value, 10) * TICKS_PER_SECOND;
    const index = Math.max(0, history.length - 1 - stepsBack);
    return { snap: history[index], index };
}

function startRewind() {
    if (!isRunning || isRewinding) return;
    stopLoop();
    isRewinding = true;
    seeker.value = 0;
    rewindPanel.classList.remove("screen--hidden");
    btnRewind.disabled = true;
}

function previewRewind() {
    const { snap } = snapshotForSeeker();
    draw(snap);
    updateHud(snap);
}

function cancelRewind() {
    if (!isRewinding) return;
    const { snap, index } = snapshotForSeeker();
    state = cloneState(snap);
    history = history.slice(0, index + 1);
    isRewinding = false;
    rewindPanel.classList.add("screen--hidden");
    btnRewind.disabled = false;
    draw(state);
    updateHud(state);
    startLoop();
}

function requestDirection(name) {
    if (OPPOSITE[state.dir] === name) return;
    state.nextDir = name;
}

document.addEventListener("keydown", (e) => {
    if (screenGame.classList.contains("screen--hidden")) return;
    if (!gameoverBox.classList.contains("screen--hidden")) return;

    if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        if (isRewinding) cancelRewind();
        else startRewind();
        return;
    }

    const dirName = KEY_TO_DIR[e.key];
    if (dirName && isRunning && !isRewinding) {
        e.preventDefault();
        requestDirection(dirName);
    }
});

nameInput.addEventListener("input", () => {
    btnPlay.disabled = nameInput.value.trim() === "";
});

nameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !btnPlay.disabled) startGame();
});

btnPlay.addEventListener("click", startGame);

btnRewind.addEventListener("click", () => {
    startRewind();
    btnRewind.blur();
});

btnCancelRewind.addEventListener("click", () => {
    cancelRewind();
    btnCancelRewind.blur();
});

seeker.addEventListener("input", previewRewind);

btnRestart.addEventListener("click", startGame);

hudHighscore.textContent = loadHighscore();