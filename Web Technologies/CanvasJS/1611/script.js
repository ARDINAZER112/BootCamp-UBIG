// 1. DOM selection + 2. Context setup
const canvas = document.getElementById('mainCanvas');
const ctx = canvas.getContext('2d');

// 3. State: satu-satunya sumber kebenaran
const state = {
    lastTime: 0,
    running: true,
    gravity: 10000,              // px/detik^2 (positif = turun, karena Y ke bawah)
    keys: {},                   // tombol yang sedang ditekan
    box: {                      // kotak pantul (dari materi)
        x: 50, y: 50, size: 80, speed: 1000, direction: 1, color: '#4b5563', trail: [],
    },
    player: {                   // pemain: gerak kiri/kanan, lompat, gravitasi
        x: 380, y: 0, w: 40, h: 40,
        vx: 0, vy: 0,
        moveSpeed: 10000,
        jumpStrength: 1700,        // lompat = vy NEGATIF (naik)
        onGround: false,
        color: '#4f46e5'
    },
};

// Input hanya mengubah state (tidak menggambar)
window.addEventListener('keydown', e => {
    state.keys[e.code] = true;
    if (e.code === 'Space') e.preventDefault();
});
window.addEventListener('keyup', e => { state.keys[e.code] = false; });

function randomColor() {
    return 'hsl(' + Math.floor(Math.random() * 360) + ', 70%, 50%)';
}

const colors = ['blue', 'green', 'yellow', 'red', 'purple', 'orange'];
let colorIndex = 0;
function switchColor() {
    colorIndex = (colorIndex + 1) % colors.length;
    return colors[colorIndex];
}

// 4. Update: hanya matematika & logika, tanpa kode menggambar
function update(dt) {
    // --- Kotak pantul ---
    const b = state.box;
    b.x += b.speed * b.direction * dt;
    if (b.x + b.size >= canvas.width) { b.x = canvas.width - b.size; b.direction = -1; }
    if (b.x <= 0) { b.x = 0; b.direction = 1; }

    // --- Pemain ---
    const p = state.player;
    p.vx = 0;
    if (state.keys['ArrowLeft'] || state.keys['KeyA']) p.vx = -p.moveSpeed;
    if (state.keys['ArrowRight'] || state.keys['KeyD']) p.vx = p.moveSpeed;

    if ((state.keys['Space'] || state.keys['ArrowUp'] || state.keys['KeyW']) && p.onGround) {
        p.vy = -p.jumpStrength;   // impuls negatif = naik
        p.onGround = false;
    }

    p.vy += state.gravity * dt; // gravitasi: percepatan positif di sumbu Y
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Batas kiri/kanan
    if (p.x < 0) p.x = 0;
    if (p.x + p.w > canvas.width) p.x = canvas.width - p.w;

    // Lantai: y >= canvas.height - tinggi objek
    const floorY = canvas.height - p.h;
    if (p.y >= floorY) {
        p.y = floorY;
        p.vy = 0;
        p.onGround = true;
    }

    if (b.x + b.size >= canvas.width) {
        b.x = canvas.width - b.size;
        b.direction = -1;
        b.color = switchColor();
    }

    if (b.x <= 0) {
        b.x = 0;
        b.direction = 1;
        b.color = switchColor();
    }

    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > 15) b.trail.shift();
}

// 5. Render: hanya menggambar, tidak mengubah state
function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);   // Clear

    // Kotak pantul
    const b = state.box;
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x, b.y, b.size, b.size);

    // Pemain
    const p = state.player;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.w, p.h);

    // Teks petunjuk
    ctx.fillStyle = '#64748b';
    ctx.font = '14px sans-serif';
    ctx.fillText('Kiri/Kanan atau A/D = gerak, Spasi/Atas/W = lompat', 12, 22);

    b.trail.forEach((pos, i) => {
        ctx.globalAlpha = i / b.trail.length * 0.1;
        ctx.fillStyle = b.color;
        ctx.fillRect(pos.x, pos.y, b.size, b.size);
    });
    ctx.globalAlpha = 1;
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x, b.y, b.size, b.size);
}

// 6. Loop dengan requestAnimationFrame + delta time (clamped)
function loop(timestamp) {
    if (!state.lastTime) state.lastTime = timestamp;

    let dt = (timestamp - state.lastTime) / 1000;   // detik
    dt = Math.min(dt, 0.1);                         // clamp anti-teleportasi
    state.lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
}
requestAnimationFrame(loop);