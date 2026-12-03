 
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let musicInterval = null;
let musicNote = 0;

const musicNotes = [262, 330, 392, 330, 294, 349, 440, 349];

function startMusic() {
    if (musicInterval) return;

    musicInterval = setInterval(() => {
        playSound(musicNotes[musicNote], 0.3);

        musicNote = (musicNote + 1) % musicNotes.length;
    }, 350);
}

function stopMusic() {
    clearInterval(musicInterval);
    musicInterval = null;
}

function playSound(frequency, duration = 0.15) {
    if (audioCtx.state === "suspended") {
        audioCtx.resume();
    }

    const oscillator = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    oscillator.connect(gain);
    gain.connect(audioCtx.destination);

    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioCtx.currentTime + duration
    );

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + duration);
}

const levelText = document.getElementById("level");
const scoreText = document.getElementById("score");
const coinCountText = document.getElementById("coinCount");
let collectedCoins = 0;
const highScoreText = document.getElementById("highScore");
const timerText = document.getElementById("timer");
const message = document.getElementById("message");
let muteBtn = document.getElementById("muteBtn");
const pauseBtn = document.getElementById("pauseBtn");

let level = 1;
let lives = 3;
let score = 0;
let highScore = localStorage.getItem("chainSwingHighScore") || 0;
let time = 0;
let running = false;
let gameOver = false;
let paused = false;
let countdownTimer = null;
let lastTime = 0;
let timerAccumulator = 0;

const keys = {};

const player = {
    x: 100,
    y: 310,
    width: 28,
    height: 40,
    vx: 0,
    vy: 0,
    speed: 4,
    jumping: false,
    swinging: false,
    swingIndex: -1,
    angle: 0,
    angularVelocity: 0,
    ropeLength: 150
};

let swings = [];
let coins = [];

function setupCoins() {
    coins = [
        { x: 350, y: 220, collected: false },
        { x: 520, y: 200, collected: false },
        { x: 690, y: 220, collected: false }
    ];
}

function setupLevel() {
    player.x = 100;
    player.y = 310;
    player.vx = 0;
    player.vy = 0;
    player.swinging = false;
    player.swingIndex = -1;
    player.jumping = false;

    swings = [
        { x: 300, y: 120 },
        { x: 480, y: 120 },
        { x: 660, y: 120 }
    ];
}
function setupLevel2() {
    player.x = 75;
    player.y = 310;
    player.vx = 0;
    player.vy = 0;
    player.swinging = false;
    player.swingIndex = -1;
    player.jumping = false;

    swings = [
        { x: 260, y: 100 },
        { x: 430, y: 80 },
        { x: 600, y: 100 },
        { x: 770, y: 80 }
    ];

    message.textContent = "LEVEL 2 - Keep swinging!";
}
function setupLevel3() {
    player.x = 75;
    player.y = 310;
    player.vx = 0;
    player.vy = 0;
    player.swinging = false;
    player.swingIndex = -1;
    player.jumping = false;

    swings = [
        { x: 220, y: 90 },
        { x: 390, y: 130 },
        { x: 560, y: 80 },
        { x: 730, y: 120 }
    ];

    message.textContent = "LEVEL 3 - Final Challenge!";
}
function loadLevel() {
    if (level === 1) {
        setupLevel();
    } else if (level === 2) {
        setupLevel2();
    } else if (level === 3) {
        setupLevel3();
    }
    setupCoins();
}
function drawWorld() {
    if (level === 1) {
    ctx.fillStyle = "#7dd3fc";
} else if (level === 2) {
    ctx.fillStyle = "#fb923c";
} else {
    ctx.fillStyle = "#a78bfa";
}

ctx.fillRect(0, 0, 900, 500);

    // Clouds
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(150, 65, 25, 0, Math.PI * 2);
    ctx.arc(180, 65, 30, 0, Math.PI * 2);
    ctx.arc(210, 65, 22, 0, Math.PI * 2);
    ctx.fill();

    // Platforms
    ctx.fillStyle = "#166534";
    ctx.fillRect(0, 350, 220, 150);
    ctx.fillRect(760, 350, 140, 150);

    // Swing anchor supports
    swings.forEach(s => {
        ctx.strokeStyle = "#78350f";
        ctx.lineWidth = 5;

        ctx.beginPath();
        ctx.moveTo(s.x, 0);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();

        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(s.x, s.y, 10, 0, Math.PI * 2);
        ctx.fill();
    });

    // Draw active rope
    if (player.swinging) {
        const anchor = swings[player.swingIndex];

        ctx.strokeStyle = "#713f12";
        ctx.lineWidth = 5;

        ctx.beginPath();
        ctx.moveTo(anchor.x, anchor.y);
        ctx.lineTo(
            player.x + player.width / 2,
            player.y + player.height / 2
        );
        ctx.stroke();
    }

    ctx.fillStyle = "#14532d";
    ctx.font = "bold 16px Arial";
    ctx.fillText("START", 70, 385);
    ctx.fillText("FINISH", 795, 385);
    // Draw Coins
coins.forEach(coin => {
    if (!coin.collected) {
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(coin.x, coin.y, 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#92400e";
        ctx.lineWidth = 2;
        ctx.stroke();
    }
});
}

function drawPlayer() {
    ctx.shadowColor = "#facc15";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(
        player.x,
        player.y,
        player.width,
        player.height
    );

    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(
        player.x + 19,
        player.y + 10,
        4,
        0,
        Math.PI * 2
    );
    ctx.fill();
    ctx.shadowBlur = 0;
}

function draw() {
    drawWorld();
    drawPlayer();
}

function findNearestSwing() {
    let nearest = -1;
    let minDistance = 190;

    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;

    swings.forEach((s, i) => {
        const distance = Math.hypot(
            px - s.x,
            py - s.y
        );

        if (distance < minDistance) {
            minDistance = distance;
            nearest = i;
        }
    });

    return nearest;
}

function attachSwing(index) {
    playSound(750,0.18);
    const anchor = swings[index];

    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;

    const dx = px - anchor.x;
    const dy = py - anchor.y;

    const distance = Math.hypot(dx, dy);

    player.swinging = true;
    player.swingIndex = index;
    player.ropeLength = 145;

    player.angle = Math.atan2(dx, dy);

    // Preserve some horizontal momentum
    player.angularVelocity =
        player.vx * Math.cos(player.angle) / player.ropeLength;

    player.jumping = false;
    player.vx = 0;
    player.vy = 0;

    // Place player on the rope
    player.x =
        anchor.x + player.ropeLength * Math.sin(player.angle)
        - player.width / 2;

    player.y =
        anchor.y + player.ropeLength * Math.cos(player.angle)
        - player.height / 2;

    message.textContent = "Swing attached! Keep moving!";
}

function releaseSwing() {
    playSound(350, 0.2);
    if (!player.swinging) return;

    const L = player.ropeLength;

    player.vx =
        L * player.angularVelocity * Math.cos(player.angle);

    player.vy =
        -L * player.angularVelocity * Math.sin(player.angle);

    player.swinging = false;
    player.swingIndex = -1;
    player.jumping = true;

    score += 10;

    message.textContent = "Released! Catch the next swing!";
}

function jump() {
    playSound(500,0.12);
    player.vy = -11;
    player.vx = 3;
    player.jumping = true;

    message.textContent = "Jump! Move towards a swing!";
}

function updatePlayer(dt) {
    const frame = Math.min(dt / 16.67, 2);

    if (player.swinging) {
        const anchor = swings[player.swingIndex];

        // Swing physics
        const gravity = 0.45;

        player.angularVelocity +=
            -(gravity / player.ropeLength) *
            Math.sin(player.angle) * frame;

        // Player controls while swinging
        if (keys["KeyA"]) {
            player.angularVelocity -= 0.0015 * frame;
        }

        if (keys["KeyD"]) {
            player.angularVelocity += 0.0015 * frame;
        }

        player.angularVelocity *= Math.pow(0.999, frame);

        player.angle += player.angularVelocity * frame;

        player.x =
            anchor.x +
            player.ropeLength * Math.sin(player.angle)
            - player.width / 2;

        player.y =
            anchor.y +
            player.ropeLength * Math.cos(player.angle)
            - player.height / 2;

    } else {
        // Horizontal movement
        if (keys["KeyA"]) {
            player.vx = -player.speed;
        } else if (keys["KeyD"]) {
            player.vx = player.speed;
        } else {
            player.vx *= Math.pow(0.94, frame);
        }

        // Gravity
        player.vy += 0.45 * frame;

        player.x += player.vx * frame;
        player.y += player.vy * frame;

        // Starting platform
        if (
            player.x < 220 &&
            player.x + player.width > 0 &&
            player.y + player.height >= 350 &&
            player.vy >= 0
        ) {
            player.y = 350 - player.height;
            player.vy = 0;
            player.jumping = false;
        }

        // Destination platform
        if (
            player.x + player.width > 760 &&
            player.x < 900 &&
            player.y + player.height >= 350 &&
            player.vy >= 0
        ) {
            player.y = 350 - player.height;
            player.vy = 0;
            winLevel();
        }
        // Coin Collection
coins.forEach(coin => {
    if (!coin.collected) {
        const distance = Math.hypot(
            player.x + player.width / 2 - coin.x,
            player.y + player.height / 2 - coin.y
        );

        if (distance < 25) {
            coin.collected = true;
            collectedCoins++;
            score += 20;
            message.textContent = "Coin collected! +20 points!";
            updateHUD();
        }
    }
});
    }

    // Falling into gap
    if (player.y > 520) {
        loseLevel();
    }
}

function winLevel() {
    stopMusic();
    playSound(900,0.4);
    if (gameOver) return;

    gameOver = true;
    running = false;
    score += 150;
    updateHUD();

    message.textContent = "AWESOME! LEVEL COMPLETED!";
}

function loseLevel() {
    if (gameOver) return;

    stopMusic();
    playSound(180, 0.5);

    lives--;
    updateHUD();

    if (lives > 0) {
        running = false;
        paused = false;
        message.textContent = "YOU FELL! Lives remaining: " + lives;

        loadLevel();
        draw();
    } else {
        gameOver = true;
        running = false;
        message.textContent = "OOPS! You fell! Try again!";
    }
}

function updateHUD() {
    levelText.textContent = "Level: " + level;
    const levelNames = {
    1: "Sky Adventure",
    2: "Desert Escape",
    3: "Mystic World"
};

document.getElementById("levelName").textContent = levelNames[level];
    scoreText.textContent = "Score: " + score;
    coinCountText.textContent = "Coins: " + collectedCoins;
    document.getElementById("lives").textContent = "Lives: " + lives;
    highScoreText.textContent = "High Score: " + highScore;
    if (score > highScore) {
        highScore = score;
        localStorage.setItem("chainSwingHighScore", highScore);
    }
    timerText.textContent = "Time: " + time + "s";
}

function gameLoop(timestamp) {
    if (!running|| paused) return;

    if (!lastTime) lastTime = timestamp;

    const dt = Math.min(timestamp - lastTime, 32);
    lastTime = timestamp;

    timerAccumulator += dt;

    if (timerAccumulator >= 1000) {
        time++;
        timerAccumulator -= 1000;
    }

    updatePlayer(dt);
    draw();
    updateHUD();

    if (running) {
        requestAnimationFrame(gameLoop);
    }
}

// Keyboard controls
document.addEventListener("keydown", (e) => {
    if (!running && e.code === "Digit1") {
        level = 1;
        message.textContent = "Level 1 selected!";
    }

    if (!running && e.code === "Digit2") {
        level = 2;
        message.textContent = "Level 2 selected!";
    }

    if (!running && e.code === "Digit3") {
        level = 3;
        message.textContent = "Level 3 selected!";
    }
    if (e.code === "Space") {
        e.preventDefault();

        if (e.repeat || !running) return;

        if (player.swinging) {
            playSound(500, 0.12);
            releaseSwing();
        } else if (player.jumping) {
            const nearest = findNearestSwing();

            if (nearest !== -1) {
                attachSwing(nearest);
            } else {
                message.textContent =
                    "Move closer to a yellow swing point!";
            }
        } else {
            jump();
        }
    }

    keys[e.code] = true;
});

document.addEventListener("keyup", (e) => {
    keys[e.code] = false;
});

// Pause and Resume
pauseBtn.onclick = () => {
    playSound(500,0.1);
    if (!running || gameOver) return;

    paused = !paused;

    if (paused) {
        stopMusic();
        pauseBtn.textContent = "RESUME";
        message.textContent = "Game Paused!";

        keys["KeyA"] = false;
        keys["KeyD"] = false;
        keys["Space"] = false;

    } else {
        pauseBtn.textContent = "PAUSE";
        startMusic();
        message.textContent = "Game Resumed!";

        lastTime = 0;
        requestAnimationFrame(gameLoop);
    }
};

// Start game
document.getElementById("startBtn").onclick = () => {
    playSound(700,0.1);
    if (running) return;

    loadLevel();
    gameOver = false;
    paused = false;
    pauseBtn.textContent = "PAUSE";
running = false;
lastTime = 0;
timerAccumulator = 0;

let count = 3;
message.textContent = "Starting in " + count + "...";

clearInterval(countdownTimer);

countdownTimer = setInterval(() => {
    count--;

    if (count > 0) {
        message.textContent = "Starting in " + count + "...";
    } else {
        clearInterval(countdownTimer);
        startMusic();
        running = true;
        message.textContent = "GO! Use D to move and SPACE to jump!";
        requestAnimationFrame(gameLoop);
    }
}, 1000);

    message.textContent = "Use D to move and SPACE to jump!";
    requestAnimationFrame(gameLoop);
};

// Restart
document.getElementById("restartBtn").onclick = () => {
    playSound(600,0.1);
    stopMusic();
    running = false;
    gameOver = false;
    paused = false;
    clearInterval(countdownTimer);
    countdownTimer = null;

    level = 1;
    score = 0;
    time = 0;

    lastTime = 0;
    timerAccumulator = 0;

    pauseBtn.textContent = "PAUSE";

    loadLevel();

    updateHUD();
    draw();

    message.textContent = "Game restarted! Ready for a new challenge?";
};
// Instructions Panel
const instructionsBtn = document.getElementById("instructionsBtn");
const instructionsPanel = document.getElementById("instructionsPanel");

instructionsBtn.onclick = () => {
    if (instructionsPanel.style.display === "none") {
        instructionsPanel.style.display = "block";
        instructionsBtn.textContent = "CLOSE INSTRUCTIONS";
    } else {
        instructionsPanel.style.display = "none";
        instructionsBtn.textContent = "HOW TO PLAY";
    }
};
setupLevel();
updateHUD();
draw();
// =================================
// LEVEL 2 - DESIGN
// =================================

const level2Design = {
    name: "Level 2 - Advanced Swing",
    platforms: [
        { x: 0, y: 350, width: 180, height: 150 },
        { x: 800, y: 350, width: 100, height: 150 }
    ],
    swings: [
        { x: 260, y: 100 },
        { x: 430, y: 80 },
        { x: 600, y: 100 },
        { x: 770, y: 80 }
    ]
};


// =================================
// LEVEL 3 - FINAL CHALLENGE
// =================================

const level3Design = {
    name: "Level 3 - Final Challenge",
    platforms: [
        { x: 0, y: 350, width: 140, height: 150 },
        { x: 840, y: 350, width: 60, height: 150 }
    ],
    swings: [
        { x: 220, y: 90 },
        { x: 390, y: 130 },
        { x: 560, y: 80 },
        { x: 730, y: 120 }
    ]
};