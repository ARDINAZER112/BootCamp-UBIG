const canvas = document.getElementById("mainCanvas");
const ctx = canvas.getContext("2d");
const W = canvas.width;
const H = canvas.height;

const state = {
    score: 0, lives: 3, running: true, lastTime: 0, keys: {},
    player: { x: (W - 80) / 2, y: H - 24 - 16, W: 80, h: 16, vx: 0, speed: 350 },
    ball: { x: 0, y: 0, r: 12, speed: 220 },
};
const { keys, player: p, ball: b } = state

window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (!state.running && (e.code === 'Enter' || e.code === 'KeyR' || e.code === 'Space')) restart();
});
window.addEventListener('keyup', e => keys[e.code] = false);

function resetBall() {
    b.x = b.r + Math.random() * (W - 2 * b.r);
    b.y = -b.r;
}

function update(dt) {
    p.vx = 0;
    if (keys.ArrowLeft || keys.KeyA) p.vx = -p.speed;
    if (keys.ArrowRight || keys.KeyD) p.vx = p.speed;
    p.x = Math.max(0, Math.min(W - p.W, p.x + p.vx * dt));

    b.y += b.speed * dt;

    const dx = b.x - Math.max(p.x, Math.min(b.x, p.x + p.W));
    const dy = b.y - Math.max(p.y, Math.min(b.y, p.y + p.h));

    if (dx * dx + dy * dy <= b.r * b.r) {
        state.score += 10;
        b.speed += 15;
        resetBall();
    } else if (b.y - b.r > H) {
        if (--state.lives <= 0) state.running = false;
        resetBall();
    }
}

function render() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'gray';
    ctx.fillRect(p.x, p.y, p.W, p.h);

    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = 'blue';
    ctx.fill();

    ctx.fillStyle = 'black';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = "left";
    ctx.fillText('Score: ' + state.score, 12, 26);
    ctx.fillText('Lives: ' + state.lives, 12, 50);

    if (!state.running) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.font = 'bold 40px sans-serif';
        ctx.fillText("Game Over", W / 2, H / 2 - 20);
        ctx.font = '20px sans-serif';
        ctx.fillText("Final Score: " + state.score, W / 2, H / 2 + 12);
        ctx.fillText("Press R or Enter or Space to restart", W / 2, H / 2 + 42);
    }
}

function loop(t) {
    const dt = Math.min((t - (state.lastTime || t)) / 1000);
    state.lastTime = t;
    update(dt);
    render();
    if (state.running) requestAnimationFrame(loop);
}

function restart() {
    Object.assign(state, { score: 0, lives: 3, lastTime: 0, running: true });
    b.speed = 220;
    p.x = (W - p.W) / 2;
    resetBall();
    requestAnimationFrame(loop);
}
resetBall();
requestAnimationFrame(loop);