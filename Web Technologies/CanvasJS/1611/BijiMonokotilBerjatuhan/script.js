const canvas = document.getElementById("mainCanvas");
const ctx = canvas.getContext("2d");

let W = window.innerWidth;
let H = window.innerHeight;
let DPR = Math.min(window.devicePixelRatio || 1, 2);

// --- PENGATURAN MENU, BACKGROUND & BACKSOUND (PERMANEN) ---
const bgToggleBtn = document.getElementById("bgToggleBtn");
const bgMenuPanel = document.getElementById("bgMenuPanel");
const bgImageEl = document.getElementById("bgImageEl");
const bgVideoEl = document.getElementById("bgVideoEl");
const bgOverlayEl = document.getElementById("bgOverlay");
const bgOpacitySlider = document.getElementById("bgOpacitySlider");
const overlayValueEl = document.getElementById("overlayValue");
const bgFileInput = document.getElementById("bgFileInput");
const bgOptionBtns = document.querySelectorAll(".bg-option-btn");

// Elemen Backsound
const bgAudioEl = document.getElementById("bgAudioEl");
const audioMuteBtn = document.getElementById("audioMuteBtn");
const audioResetBtn = document.getElementById("audioResetBtn");
const audioVolumeSlider = document.getElementById("audioVolumeSlider");
const volumeValueEl = document.getElementById("volumeValue");
const audioFileInput = document.getElementById("audioFileInput");
const audioFileNameEl = document.getElementById("audioFileName");

const BG_SOURCES = {
    image: "./assets/bg.png",
    gif: "./assets/bg.gif",
    video: "./assets/bg.mp4"
};
const DEFAULT_AUDIO_SRC = "./assets/bgm.mp3";

const DB_NAME = "GameMediaDB";
const STORE_NAME = "mediaStore";

// --- LOGO / IKON GAME (POJOK KIRI ATAS) ---
const logoImg = new Image();
logoImg.src = "./icon/icon.jpeg";
let logoLoaded = false;

logoImg.onload = () => {
    logoLoaded = true;
    if (state.scene === "menu" || state.scene === "difficulty") render();
};

logoImg.onerror = () => {
    logoLoaded = false;
};

function drawLogo(x, y, size) {
    ctx.save();

    roundRect(x, y, size, size, size * 0.24);
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.5)";
    ctx.stroke();

    if (logoLoaded && logoImg.complete && logoImg.naturalWidth > 0) {
        roundRect(x + 3, y + 3, size - 6, size - 6, size * 0.2);
        ctx.clip();
        ctx.drawImage(logoImg, x + 3, y + 3, size - 6, size - 6);
    } else {
        const cx = x + size / 2;
        const cy = y + size / 2;

        ctx.beginPath();
        ctx.ellipse(cx, cy, size * 0.2, size * 0.3, -Math.PI / 6, 0, Math.PI * 2);
        const grad = ctx.createLinearGradient(x, y, x + size, y + size);
        grad.addColorStop(0, "#38bdf8");
        grad.addColorStop(1, "#34d399");
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(cx - size * 0.08, cy + size * 0.14);
        ctx.quadraticCurveTo(cx, cy, cx + size * 0.1, cy - size * 0.15);
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2.5;
        ctx.lineCap = "round";
        ctx.stroke();
    }

    ctx.restore();
}

function openMediaDB() {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE_NAME);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

async function saveItemToDB(key, data) {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(data, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

async function getItemFromDB(key) {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

async function deleteItemFromDB(key) {
    const db = await openMediaDB();
    return new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).delete(key);
        tx.oncomplete = () => resolve();
    });
}

// Toggle buka/tutup panel Pengaturan
bgToggleBtn.addEventListener("click", () => {
    bgMenuPanel.classList.toggle("open");
    bgToggleBtn.blur();
});

document.addEventListener("click", (e) => {
    if (!e.target.closest(".bg-menu-wrapper")) {
        bgMenuPanel.classList.remove("open");
    }
});

// --- KONTROL BACKGROUND ---
function updateOverlayOpacity(val) {
    bgOverlayEl.style.background = `rgba(9, 13, 24, ${val / 100})`;
    overlayValueEl.textContent = `${val}%`;
    localStorage.setItem("bgOverlayOpacity", val);
}

bgOpacitySlider.addEventListener("input", (e) => {
    updateOverlayOpacity(e.target.value);
});

function applyBackground(type, customUrl = null) {
    const src = customUrl || BG_SOURCES[type];

    bgOptionBtns.forEach(btn => {
        btn.classList.toggle("active", btn.dataset.type === type);
    });

    if (type === "video") {
        bgImageEl.style.display = "none";
        bgVideoEl.style.display = "block";
        bgVideoEl.src = src;
        bgVideoEl.play().catch(() => { });
    } else {
        bgVideoEl.pause();
        bgVideoEl.style.display = "none";
        bgVideoEl.removeAttribute("src");
        bgImageEl.style.display = "block";
        bgImageEl.src = src;
    }
}

bgOptionBtns.forEach(btn => {
    btn.addEventListener("click", async () => {
        const type = btn.dataset.type;
        localStorage.setItem("bgMode", "preset");
        localStorage.setItem("bgPresetType", type);
        await deleteItemFromDB("savedBg");
        applyBackground(type);
        btn.blur();
    });
});

bgFileInput.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    let type = "image";
    if (file.type.startsWith("video/")) type = "video";
    else if (file.type === "image/gif") type = "gif";

    await saveItemToDB("savedBg", { type, file });
    localStorage.setItem("bgMode", "custom");

    const fileUrl = URL.createObjectURL(file);
    applyBackground(type, fileUrl);
    bgFileInput.blur();
});

bgImageEl.onerror = () => {
    bgImageEl.style.display = "none";
};

// --- KONTROL BACKSOUND (AUDIO) ---
let audioEnabled = localStorage.getItem("bgmEnabled") !== "false";

function tryPlayBacksound() {
    if (audioEnabled && bgAudioEl.paused && bgAudioEl.src) {
        bgAudioEl.play().catch(() => { });
    }
}

// Browser memblokir autoplay audio sebelum interaksi pertama user; jalankan otomatis saat klik/tap/tombol pertama
["click", "touchstart", "keydown"].forEach(evt => {
    window.addEventListener(evt, tryPlayBacksound, { once: true });
});

function updateAudioMuteUI() {
    if (audioEnabled) {
        audioMuteBtn.textContent = "🔊 Aktif";
        audioMuteBtn.classList.add("active");
        bgAudioEl.muted = false;
        tryPlayBacksound();
    } else {
        audioMuteBtn.textContent = "🔇 Nonaktif";
        audioMuteBtn.classList.remove("active");
        bgAudioEl.muted = true;
    }
    localStorage.setItem("bgmEnabled", audioEnabled);
}

audioMuteBtn.addEventListener("click", () => {
    audioEnabled = !audioEnabled;
    updateAudioMuteUI();
    audioMuteBtn.blur();
});

function updateAudioVolume(val) {
    bgAudioEl.volume = val / 100;
    volumeValueEl.textContent = `${val}%`;
    localStorage.setItem("bgmVolume", val);
}

audioVolumeSlider.addEventListener("input", (e) => {
    updateAudioVolume(e.target.value);
});

audioFileInput.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    await saveItemToDB("savedAudio", { name: file.name, file });
    localStorage.setItem("bgmMode", "custom");

    const fileUrl = URL.createObjectURL(file);
    bgAudioEl.src = fileUrl;
    audioFileNameEl.textContent = `Audio: ${file.name}`;
    audioEnabled = true;
    updateAudioMuteUI();
    bgAudioEl.play().catch(() => { });
    audioFileInput.blur();
});

audioResetBtn.addEventListener("click", async () => {
    await deleteItemFromDB("savedAudio");
    localStorage.setItem("bgmMode", "default");
    bgAudioEl.src = DEFAULT_AUDIO_SRC;
    audioFileNameEl.textContent = "Audio: Bawaan (bgm.mp3)";
    if (audioEnabled) bgAudioEl.play().catch(() => { });
    audioResetBtn.blur();
});

// Muat semua pengaturan Background & Backsound saat halaman dibuka
async function loadAllSettings() {
    // 1. Background
    const savedOpacity = localStorage.getItem("bgOverlayOpacity") || 70;
    bgOpacitySlider.value = savedOpacity;
    updateOverlayOpacity(savedOpacity);

    const bgMode = localStorage.getItem("bgMode");
    if (bgMode === "custom") {
        const savedBg = await getItemFromDB("savedBg");
        if (savedBg && savedBg.file) {
            applyBackground(savedBg.type, URL.createObjectURL(savedBg.file));
        } else {
            applyBackground("image");
        }
    } else {
        applyBackground(localStorage.getItem("bgPresetType") || "image");
    }

    // 2. Backsound
    const savedVol = localStorage.getItem("bgmVolume") || 50;
    audioVolumeSlider.value = savedVol;
    updateAudioVolume(savedVol);

    const bgmMode = localStorage.getItem("bgmMode");
    if (bgmMode === "custom") {
        const savedAudio = await getItemFromDB("savedAudio");
        if (savedAudio && savedAudio.file) {
            bgAudioEl.src = URL.createObjectURL(savedAudio.file);
            audioFileNameEl.textContent = `Audio: ${savedAudio.name}`;
        } else {
            bgAudioEl.src = DEFAULT_AUDIO_SRC;
            audioFileNameEl.textContent = "Audio: Bawaan (bgm.mp3)";
        }
    } else {
        bgAudioEl.src = DEFAULT_AUDIO_SRC;
        audioFileNameEl.textContent = "Audio: Bawaan (bgm.mp3)";
    }

    updateAudioMuteUI();
}

loadAllSettings();

// --- DATA & KONFIGURASI GAME ---
const MODES = {
    grow: "Papan Memanjang",
    speed: "Bola Makin Cepat",
    dodge: "Menghindar",
    ball: "Jadi Bola",
};

const MODE_INFO = [
    { key: "grow", num: "1", title: "Papan Memanjang", desc: "Tangkap biji untuk memperlebar papanmu", color: "#38bdf8" },
    { key: "speed", num: "2", title: "Bola Makin Cepat", desc: "Kecepatan meningkat di setiap tangkapan", color: "#a78bfa" },
    { key: "dodge", num: "3", title: "Menghindar", desc: "Hindari hujan biji merah yang terus bertambah", color: "#fb7185" },
    { key: "ball", num: "4", title: "Jadi Bola", desc: "Kendalikan biji & lolos dari kejaran papan", color: "#34d399" },
];

const DIFFICULTY = {
    easy: { label: "Mudah", lives: 5, ball: 180, paddle: 1.25, ramp: 0.6, grow: 14, spawn: 7, maxBalls: 8, color: "#34d399" },
    normal: { label: "Normal", lives: 3, ball: 220, paddle: 1, ramp: 1, grow: 10, spawn: 5, maxBalls: 12, color: "#fbbf24" },
    hard: { label: "Sulit", lives: 2, ball: 280, paddle: 0.8, ramp: 1.5, grow: 6, spawn: 3.5, maxBalls: 16, color: "#fb7185" },
};

const state = {
    scene: "menu",
    mode: "grow",
    difficulty: "normal",
    score: 0, lives: 3, running: false, paused: false, lastTime: 0, rafId: 0, keys: {},
    touchDir: 0,
    player: { x: (W - 90) / 2, y: H - 40 - 16, W: 90, h: 16, vx: 0, speed: 450 },
    balls: [],
    dodge: { timer: 0, bonus: 0 },
    hero: { x: 0, y: 0, r: 14, speed: 450, fall: 150 },
    chase: 150,
    clickableCards: [],
    hoveredCard: -1,
};
const { keys, player: p } = state;

function isMobile() {
    return W < 640;
}

function resizeCanvas() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    const bottomMargin = isMobile() ? 54 : 36;
    p.y = H - bottomMargin - p.h;
    p.x = Math.max(0, Math.min(W - p.W, p.x));
    state.hero.x = Math.max(state.hero.r, Math.min(W - state.hero.r, state.hero.x));

    if (state.scene !== "game" || !state.running || state.paused) {
        render();
    }
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// --- KONTROL KEYBOARD, MOUSE & SENTUH (TOUCH) ---
window.addEventListener("keydown", e => {
    keys[e.code] = true;

    if (state.scene === "menu") {
        if (e.code === "Digit1") chooseMode("grow");
        if (e.code === "Digit2") chooseMode("speed");
        if (e.code === "Digit3") chooseMode("dodge");
        if (e.code === "Digit4") chooseMode("ball");
    } else if (state.scene === "difficulty") {
        if (e.code === "Digit1") startGame("easy");
        if (e.code === "Digit2") startGame("normal");
        if (e.code === "Digit3") startGame("hard");
        if (e.code === "Escape" || e.code === "KeyM" || e.code === "Backspace") {
            state.scene = "menu";
            state.hoveredCard = -1;
            render();
        }
    } else if (state.paused) {
        if (e.code === "KeyP" || e.code === "Escape") togglePause();
        if (e.code === "KeyM") {
            state.paused = false;
            state.running = false;
            state.scene = "menu";
            render();
        }
    } else if (!state.running) {
        if (e.code === "Enter" || e.code === "KeyR" || e.code === "Space") restart();
        if (e.code === "KeyM") { state.scene = "menu"; render(); }
    } else if (e.code === "KeyP" || e.code === "Escape") {
        togglePause();
    }
});
window.addEventListener("keyup", e => keys[e.code] = false);

function getPointCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: (clientX - rect.left) * (W / rect.width),
        y: (clientY - rect.top) * (H / rect.height)
    };
}

canvas.addEventListener("mousemove", (e) => {
    if (state.clickableCards.length === 0) {
        canvas.style.cursor = "default";
        return;
    }
    const { x, y } = getPointCoords(e.clientX, e.clientY);
    const idx = state.clickableCards.findIndex(
        c => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h
    );
    canvas.style.cursor = idx !== -1 ? "pointer" : "default";
    if (idx !== state.hoveredCard) {
        state.hoveredCard = idx;
        render();
    }
});

canvas.addEventListener("click", (e) => {
    const { x, y } = getPointCoords(e.clientX, e.clientY);
    const card = state.clickableCards.find(
        c => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h
    );
    if (card) card.action();
});

let touchStartX = null;
let touchMode = "none";

canvas.addEventListener("touchstart", (e) => {
    const touch = e.touches[0];
    const { x, y } = getPointCoords(touch.clientX, touch.clientY);

    const card = state.clickableCards.find(
        c => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h
    );
    if (card) {
        e.preventDefault();
        card.action();
        return;
    }

    if (state.scene === "game" && state.running && !state.paused) {
        e.preventDefault();
        touchStartX = x;
        touchMode = "tap";
        state.touchDir = x < W / 2 ? -1 : 1;
    }
}, { passive: false });

canvas.addEventListener("touchmove", (e) => {
    if (state.scene !== "game" || !state.running || state.paused) return;
    e.preventDefault();
    const touch = e.touches[0];
    const { x } = getPointCoords(touch.clientX, touch.clientY);

    if (touchStartX !== null && Math.abs(x - touchStartX) > 10) {
        touchMode = "drag";
    }

    if (touchMode === "drag") {
        state.touchDir = 0;
        if (state.mode === "ball") {
            state.hero.x = clamp(x, state.hero.r, W - state.hero.r);
        } else {
            p.x = clamp(x - p.W / 2, 0, W - p.W);
        }
    }
}, { passive: false });

canvas.addEventListener("touchend", () => {
    state.touchDir = 0;
    touchStartX = null;
    touchMode = "none";
});

// --- HELPER GAMBAR UI ---
function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
}

function drawStyledBall(x, y, r, mainColor, lightColor) {
    ctx.save();
    const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    grad.addColorStop(0, lightColor);
    grad.addColorStop(0.65, mainColor);
    grad.addColorStop(1, "#0f172a");

    ctx.shadowColor = mainColor;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
}

function drawPaddle() {
    const isEnemy = state.mode === "ball";
    const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    if (isEnemy) {
        grad.addColorStop(0, "#f87171");
        grad.addColorStop(1, "#991b1b");
    } else {
        grad.addColorStop(0, "#f8fafc");
        grad.addColorStop(1, "#94a3b8");
    }

    ctx.save();
    ctx.shadowColor = isEnemy ? "rgba(239, 68, 68, 0.5)" : "rgba(255, 255, 255, 0.25)";
    ctx.shadowBlur = 12;
    roundRect(p.x, p.y, p.W, p.h, 8);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
}

// --- LOGIKA PERMAINAN ---
function newBall(speed) {
    const radius = isMobile() ? 10 : 12;
    return { x: 0, y: 0, r: radius, speed };
}

function resetBall(b, offset = 0) {
    b.x = b.r + Math.random() * (W - 2 * b.r);
    b.y = -b.r - offset;
}

function loseLife() {
    if (--state.lives <= 0) state.running = false;
}

function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

function respawnHero() {
    const h = state.hero;
    h.x = h.r + Math.random() * (W - 2 * h.r);
    h.y = -h.r;
}

function getInputDir() {
    let dir = state.touchDir;
    if (keys.ArrowLeft || keys.KeyA) dir -= 1;
    if (keys.ArrowRight || keys.KeyD) dir += 1;
    return clamp(dir, -1, 1);
}

function updateBallMode(dt, cfg) {
    const h = state.hero;

    const dir = getInputDir();
    h.x = clamp(h.x + dir * h.speed * dt, h.r, W - h.r);
    h.y += h.fall * dt;

    const diff = h.x - (p.x + p.W / 2);
    const step = state.chase * dt;
    p.x = clamp(p.x + clamp(diff, -step, step), 0, W - p.W);

    const dx = h.x - clamp(h.x, p.x, p.x + p.W);
    const dy = h.y - clamp(h.y, p.y, p.y + p.h);
    if (dx * dx + dy * dy <= h.r * h.r) {
        loseLife();
        respawnHero();
    } else if (h.y - h.r > H) {
        state.score += 10;
        respawnHero();
    }

    for (const b of state.balls) {
        b.y += b.speed * dt;
        if (b.y - b.r > H) resetBall(b, Math.random() * 150);
    }

    const dg = state.dodge;
    dg.timer += dt;
    if (dg.timer >= cfg.spawn) {
        dg.timer = 0;
        state.chase = Math.min(state.chase + 12 * cfg.ramp, 340);
        for (const b of state.balls) b.speed += 15 * cfg.ramp;
        if (state.balls.length < cfg.maxBalls) {
            const nb = newBall(cfg.ball);
            resetBall(nb, Math.random() * 100);
            state.balls.push(nb);
        }
    }
}

function update(dt) {
    const cfg = DIFFICULTY[state.difficulty];

    if (state.mode === "ball") { updateBallMode(dt, cfg); return; }

    p.vx = getInputDir() * p.speed;
    p.x = Math.max(0, Math.min(W - p.W, p.x + p.vx * dt));

    for (const b of state.balls) {
        b.y += b.speed * dt;

        const dx = b.x - Math.max(p.x, Math.min(b.x, p.x + p.W));
        const dy = b.y - Math.max(p.y, Math.min(b.y, p.y + p.h));
        const hit = dx * dx + dy * dy <= b.r * b.r;
        const missed = b.y - b.r > H;

        if (state.mode === "dodge") {
            if (hit) {
                loseLife();
                resetBall(b, Math.random() * 150);
            } else if (missed) {
                state.score += 10;
                resetBall(b, Math.random() * 150);
            }
        } else {
            if (hit) {
                state.score += 10;
                if (state.mode === "grow") {
                    const maxW = Math.min(360, W * 0.65);
                    const newW = Math.min(p.W + cfg.grow, maxW);
                    p.x = clamp(p.x - (newW - p.W) / 2, 0, W - newW);
                    p.W = newW;
                } else {
                    b.speed += 50 * cfg.ramp;
                    p.speed += 35 * cfg.ramp;
                }
                resetBall(b);
            } else if (missed) {
                loseLife();
                resetBall(b);
            }
        }
    }

    if (state.mode === "dodge") {
        const dg = state.dodge;
        dg.timer += dt;
        if (dg.timer >= cfg.spawn) {
            dg.timer = 0;
            dg.bonus += 25 * cfg.ramp;
            for (const b of state.balls) b.speed += 100 * cfg.ramp;
            if (state.balls.length < cfg.maxBalls) {
                const nb = newBall(cfg.ball + dg.bonus);
                resetBall(nb, Math.random() * 100);
                state.balls.push(nb);
            }
        }
    }
}

// --- TAMPILAN MENU & OVERLAY ---
function drawMenu() {
    state.clickableCards = [];
    const mobile = isMobile();

    const startX = mobile ? 20 : Math.min(64, W * 0.06);
    const logoY = mobile ? 14 : 20;
    const logoSize = mobile ? 64 : 128;

    // Gambar logo di pojok kiri atas (di atas menu mode game)
    drawLogo(startX, logoY, logoSize);

    const cardW = mobile ? W - 40 : Math.min(460, W - startX * 2);
    const cardH = mobile ? 64 : 76;
    const gap = mobile ? 10 : 14;
    const titleSize = mobile ? clamp(W * 0.072, 22, 30) : 40;
    const subSize = mobile ? 13 : 16;

    const minTop = logoY + logoSize + (mobile ? 16 : 24);
    const totalH = 95 + MODE_INFO.length * (cardH + gap) + 48;
    const baseTop = Math.max(minTop, (H - totalH) / 2);

    ctx.save();
    ctx.textAlign = "left";
    ctx.font = `800 ${titleSize}px 'Segoe UI', sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(56, 189, 248, 0.45)";
    ctx.shadowBlur = 18;
    ctx.fillText("Biji Monokotil Berjatuhan", startX, baseTop + 28);
    ctx.restore();

    ctx.textAlign = "left";
    ctx.font = `500 ${subSize}px 'Segoe UI', sans-serif`;
    ctx.fillStyle = "#94a3b8";
    ctx.fillText(
        mobile ? "Tap kartu mode untuk mulai bermain" : "Pilih mode permainan (Klik kartu atau tekan tombol 1–4)",
        startX,
        baseTop + (mobile ? 52 : 64)
    );

    const startY = baseTop + (mobile ? 72 : 94);

    MODE_INFO.forEach((m, i) => {
        const y = startY + i * (cardH + gap);
        const isHovered = state.hoveredCard === i;

        state.clickableCards.push({
            x: startX, y, w: cardW, h: cardH,
            action: () => chooseMode(m.key)
        });

        roundRect(startX, y, cardW, cardH, 14);
        ctx.fillStyle = isHovered ? "rgba(30, 41, 59, 0.9)" : "rgba(15, 23, 42, 0.72)";
        ctx.fill();
        ctx.lineWidth = isHovered ? 2 : 1.5;
        ctx.strokeStyle = isHovered ? m.color : "rgba(255, 255, 255, 0.14)";
        ctx.stroke();

        const badgeSize = mobile ? 36 : 44;
        const badgeY = y + (cardH - badgeSize) / 2;
        roundRect(startX + 14, badgeY, badgeSize, badgeSize, 10);
        ctx.fillStyle = isHovered ? m.color : "rgba(255, 255, 255, 0.08)";
        ctx.fill();

        ctx.textAlign = "center";
        ctx.font = `700 ${mobile ? 16 : 20}px 'Segoe UI', sans-serif`;
        ctx.fillStyle = isHovered ? "#0f172a" : m.color;
        ctx.fillText(m.num, startX + 14 + badgeSize / 2, badgeY + badgeSize * 0.66);

        const textX = startX + 14 + badgeSize + 14;
        ctx.textAlign = "left";
        ctx.font = `700 ${mobile ? 15 : 19}px 'Segoe UI', sans-serif`;
        ctx.fillStyle = "#f8fafc";
        ctx.fillText(m.title, textX, y + (mobile ? 27 : 34));

        ctx.font = `400 ${mobile ? 12 : 14}px 'Segoe UI', sans-serif`;
        ctx.fillStyle = "#94a3b8";
        ctx.fillText(m.desc, textX, y + (mobile ? 46 : 56));
    });

    const footerY = startY + MODE_INFO.length * (cardH + gap) + 10;
    const pillW = mobile ? cardW : Math.min(420, cardW);
    roundRect(startX, footerY, pillW, 36, 18);
    ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = `500 ${mobile ? 12 : 14}px 'Segoe UI', sans-serif`;
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText(
        mobile ? "Geser jari / Tap kiri-kanan untuk bergerak" : "Gerak: ◀ ▶ atau A / D   •   Pause: P / Esc",
        startX + pillW / 2,
        footerY + 23
    );
}

function drawDifficultyMenu() {
    state.clickableCards = [];
    const mobile = isMobile();

    const keysLabel = ["easy", "normal", "hard"];
    const startX = mobile ? 20 : Math.min(64, W * 0.06);
    const logoY = mobile ? 14 : 20;
    const logoSize = mobile ? 64 : 128;

    // Logo tetap tampil konsisten di layar pilih kesulitan
    drawLogo(startX, logoY, logoSize);

    const cardW = mobile ? W - 40 : Math.min(440, W - startX * 2);
    const cardH = mobile ? 72 : 84;
    const gap = mobile ? 12 : 16;

    const minTop = logoY + logoSize + (mobile ? 18 : 26);
    const totalH = 115 + keysLabel.length * (cardH + gap) + 46;
    const baseTop = Math.max(minTop, (H - totalH) / 2);

    ctx.textAlign = "left";
    ctx.font = "600 13px 'Segoe UI', sans-serif";
    ctx.fillStyle = "#38bdf8";
    ctx.fillText("MODE TERPILIH", startX, baseTop + 16);

    ctx.font = `800 ${mobile ? 26 : 36}px 'Segoe UI', sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(MODES[state.mode], startX, baseTop + (mobile ? 48 : 56));

    ctx.font = `500 ${mobile ? 14 : 16}px 'Segoe UI', sans-serif`;
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("Pilih tingkat kesulitan:", startX, baseTop + (mobile ? 74 : 90));

    const startY = baseTop + (mobile ? 96 : 120);

    keysLabel.forEach((k, i) => {
        const c = DIFFICULTY[k];
        const y = startY + i * (cardH + gap);
        const isHovered = state.hoveredCard === i;

        state.clickableCards.push({
            x: startX, y, w: cardW, h: cardH,
            action: () => startGame(k)
        });

        roundRect(startX, y, cardW, cardH, 14);
        ctx.fillStyle = isHovered ? "rgba(30, 41, 59, 0.92)" : "rgba(15, 23, 42, 0.72)";
        ctx.fill();
        ctx.lineWidth = isHovered ? 2 : 1.5;
        ctx.strokeStyle = isHovered ? c.color : "rgba(255, 255, 255, 0.14)";
        ctx.stroke();

        const badgeSize = mobile ? 36 : 44;
        const badgeY = y + (cardH - badgeSize) / 2;
        roundRect(startX + 14, badgeY, badgeSize, badgeSize, 10);
        ctx.fillStyle = isHovered ? c.color : "rgba(255, 255, 255, 0.08)";
        ctx.fill();

        ctx.textAlign = "center";
        ctx.font = `700 ${mobile ? 16 : 20}px 'Segoe UI', sans-serif`;
        ctx.fillStyle = isHovered ? "#0f172a" : c.color;
        ctx.fillText(String(i + 1), startX + 14 + badgeSize / 2, badgeY + badgeSize * 0.66);

        const textX = startX + 14 + badgeSize + 14;
        ctx.textAlign = "left";
        ctx.font = `700 ${mobile ? 17 : 20}px 'Segoe UI', sans-serif`;
        ctx.fillStyle = c.color;
        ctx.fillText(c.label, textX, y + (mobile ? 30 : 38));

        ctx.font = `400 ${mobile ? 12 : 14}px 'Segoe UI', sans-serif`;
        ctx.fillStyle = "#cbd5e1";
        ctx.fillText(`${c.lives} Nyawa  •  Kecepatan Awal ${c.ball} px/s`, textX, y + (mobile ? 50 : 61));
    });

    const backY = startY + keysLabel.length * (cardH + gap) + 14;
    const backW = mobile ? 170 : 210;
    const backH = 38;
    state.clickableCards.push({
        x: startX, y: backY, w: backW, h: backH,
        action: () => { state.scene = "menu"; state.hoveredCard = -1; render(); }
    });

    roundRect(startX, backY, backW, backH, 10);
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = "600 13px 'Segoe UI', sans-serif";
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText("← Kembali (Esc / M)", startX + backW / 2, backY + 24);
}

function drawHero() {
    const h = state.hero;
    drawStyledBall(h.x, h.y, h.r, "#10b981", "#a7f3d0");
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r + 3, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#fde047";
    ctx.stroke();
}

function drawHUD() {
    const mobile = isMobile();
    const hudX = mobile ? 14 : 20;
    const hudY = mobile ? 14 : 20;
    const hudW = mobile ? 175 : 220;
    const hudH = mobile ? 64 : 74;

    roundRect(hudX, hudY, hudW, hudH, 14);
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.font = `700 ${mobile ? 17 : 20}px 'Segoe UI', sans-serif`;
    ctx.fillStyle = "#f8fafc";
    ctx.fillText("Skor: " + state.score, hudX + 14, hudY + (mobile ? 26 : 30));

    const hearts = "♥ ".repeat(Math.max(0, state.lives)).trim();
    ctx.font = `700 ${mobile ? 15 : 18}px 'Segoe UI', sans-serif`;
    ctx.fillStyle = "#fb7185";
    ctx.fillText(hearts || "0", hudX + 14, hudY + (mobile ? 50 : 58));

    const badgeY = hudY + hudH + 8;
    roundRect(hudX, badgeY, hudW, 28, 9);
    ctx.fillStyle = "rgba(15, 23, 42, 0.6)";
    ctx.fill();

    ctx.font = `600 ${mobile ? 11 : 13}px 'Segoe UI', sans-serif`;
    ctx.fillStyle = "#94a3b8";
    const extraInfo = (state.mode === "dodge" || state.mode === "ball") ? ` • ${state.balls.length} Biji` : "";
    ctx.fillText(`${MODES[state.mode]} (${DIFFICULTY[state.difficulty].label})${extraInfo}`, hudX + 12, badgeY + 18);

    if (state.running && !state.paused) {
        const pauseBtnW = 40;
        const pauseBtnH = 38;
        const pauseBtnX = W - (mobile ? 14 : 20) - pauseBtnW;
        const pauseBtnY = (mobile ? 14 : 20) + 48;

        state.clickableCards.push({
            x: pauseBtnX, y: pauseBtnY, w: pauseBtnW, h: pauseBtnH,
            action: () => togglePause()
        });

        roundRect(pauseBtnX, pauseBtnY, pauseBtnW, pauseBtnH, 10);
        ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.font = "700 14px 'Segoe UI', sans-serif";
        ctx.fillStyle = "#f8fafc";
        ctx.fillText("❚❚", pauseBtnX + pauseBtnW / 2, pauseBtnY + 24);
    }
}

function drawCenterModal(title, titleColor, subtitle, buttons) {
    ctx.fillStyle = "rgba(2, 6, 23, 0.68)";
    ctx.fillRect(0, 0, W, H);

    const mobile = isMobile();
    const boxW = Math.min(400, W - 32);
    const boxH = mobile ? 245 : 265;
    const bx = (W - boxW) / 2;
    const by = (H - boxH) / 2;

    roundRect(bx, by, boxW, boxH, 20);
    ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = `800 ${mobile ? 30 : 38}px 'Segoe UI', sans-serif`;
    ctx.fillStyle = titleColor;
    ctx.fillText(title, W / 2, by + 58);

    ctx.font = `600 ${mobile ? 16 : 20}px 'Segoe UI', sans-serif`;
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(subtitle, W / 2, by + 94);

    const btnW = boxW - 48;
    const btnH = 42;
    buttons.forEach((btn, i) => {
        const btnX = bx + 24;
        const btnY = by + 122 + i * (btnH + 12);

        state.clickableCards.push({
            x: btnX, y: btnY, w: btnW, h: btnH,
            action: btn.action
        });

        roundRect(btnX, btnY, btnW, btnH, 11);
        ctx.fillStyle = btn.primary ? "#2563eb" : "rgba(255, 255, 255, 0.08)";
        ctx.fill();
        ctx.strokeStyle = btn.primary ? "#60a5fa" : "rgba(255, 255, 255, 0.16)";
        ctx.stroke();

        ctx.font = "600 14px 'Segoe UI', sans-serif";
        ctx.fillStyle = "#ffffff";
        ctx.fillText(btn.label, W / 2, btnY + 26);
    });
}

function render() {
    ctx.clearRect(0, 0, W, H);
    state.clickableCards = [];

    if (state.scene === "menu") { drawMenu(); return; }
    if (state.scene === "difficulty") { drawDifficultyMenu(); return; }

    drawPaddle();

    const ballColors = {
        dodge: ["#ef4444", "#fca5a5"],
        ball: ["#3b82f6", "#93c5fd"]
    }[state.mode] || ["#38bdf8", "#bae6fd"];

    for (const b of state.balls) {
        drawStyledBall(b.x, b.y, b.r, ballColors[0], ballColors[1]);
    }
    if (state.mode === "ball") drawHero();

    drawHUD();

    if (!state.running) {
        drawCenterModal(
            "GAME OVER",
            "#fb7185",
            `Skor Akhir: ${state.score}`,
            [
                { label: "Main Lagi (R / Enter / Tap)", primary: true, action: () => restart() },
                { label: "Kembali ke Menu (M)", primary: false, action: () => { state.scene = "menu"; render(); } }
            ]
        );
    } else if (state.paused) {
        drawCenterModal(
            "JEDA",
            "#38bdf8",
            "Permainan dihentikan sementara",
            [
                { label: "Lanjutkan (P / Esc / Tap)", primary: true, action: () => togglePause() },
                { label: "Kembali ke Menu (M)", primary: false, action: () => { state.paused = false; state.running = false; state.scene = "menu"; render(); } }
            ]
        );
    }
}

// --- LOOP & STATE MANAGEMENT ---
function loop(t) {
    const dt = Math.min((t - (state.lastTime || t)) / 1000, 0.1);
    state.lastTime = t;
    update(dt);
    render();
    if (state.running) schedule();
}

function schedule() {
    state.rafId = requestAnimationFrame(loop);
}

function togglePause() {
    state.paused = !state.paused;
    if (state.paused) {
        cancelAnimationFrame(state.rafId);
        render();
    } else {
        state.lastTime = 0;
        schedule();
    }
}

function chooseMode(mode) {
    state.mode = mode;
    state.scene = "difficulty";
    state.hoveredCard = -1;
    render();
}

function startGame(difficulty) {
    state.difficulty = difficulty;
    state.scene = "game";
    state.hoveredCard = -1;
    canvas.style.cursor = "default";
    restart();
}

function restart() {
    const cfg = DIFFICULTY[state.difficulty];
    Object.assign(state, { score: 0, lives: cfg.lives, lastTime: 0, running: true, paused: false, touchDir: 0 });
    state.dodge.timer = 0;
    state.dodge.bonus = 0;

    const mobile = isMobile();
    p.speed = mobile ? 380 : 460;
    const baseW = state.mode === "dodge" ? (mobile ? 46 : 55) : (mobile ? 74 : 90);
    p.W = state.mode === "ball"
        ? Math.round((mobile ? 74 : 90) / cfg.paddle)
        : Math.round(baseW * cfg.paddle);
    p.x = (W - p.W) / 2;
    p.y = H - (mobile ? 54 : 36) - p.h;

    if (state.mode === "ball") {
        state.hero.r = mobile ? 12 : 14;
        state.hero.fall = cfg.ball * 0.7;
        state.chase = 150 * cfg.ramp;
        respawnHero();
        state.balls = [];
        for (let i = 0; i < 3; i++) {
            const d = newBall(cfg.ball);
            resetBall(d, Math.random() * 200);
            state.balls.push(d);
        }
    } else {
        const b = newBall(cfg.ball);
        resetBall(b);
        state.balls = [b];
    }

    schedule();
}

render();