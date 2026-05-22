// ==========================================
// 1. CONFIGURACIÓN E IDIOMAS
// ==========================================
const FIREBASE_URL = "https://proyecto-marco-7d9fc-default-rtdb.firebaseio.com/GameLeaderboard.json";

let currentLang = 'en';
const i18n = {
    en: {
        title: "M.A.R.C.O. QUEST", wrText: "🏆 TOP AGENT:", instTitle: "MISSION BRIEFING",
        instText: "Help WALL-E gather Data Modules. Avoid Radioactive Barrels and Mutant Bugs.",
        instEs: "(Ayuda a WALL-E a juntar datos y esquivar obstáculos)",
        controlsText: "🎮 TAP SCREEN OR SPACE TO JUMP", enterName: "AGENT IDENTIFICATION:", diffText: "DIFFICULTY:",
        start: "START MISSION", viewRank: "VIEW RANKINGS", hudData: "DATA:", hudLives: "HP:",
        leaderTitle: "🏆 HALL OF FAME", closeBtn: "CLOSE", missionFailed: "MISSION FAILED",
        dataRecovered: "DATA RECOVERED:", saveBtn: "UPLOAD TO FIREBASE", playAgain: "PLAY AGAIN",
        errorName: "Agent, please enter your ID!", errorExists: "Name already registered in Database! Choose another."
    },
    es: {
        title: "M.A.R.C.O. QUEST", wrText: "🏆 MEJOR AGENTE:", instTitle: "INFORME DE MISIÓN",
        instText: "Ayuda a WALL-E a recolectar datos. Evita barriles radiactivos y bichos mutantes.",
        instEs: "(Help WALL-E gather Data Modules. Avoid obstacles)",
        controlsText: "🎮 TOCA LA PANTALLA O ESPACIO PARA SALTAR", enterName: "IDENTIFICACIÓN DE AGENTE:", diffText: "DIFICULTAD:",
        start: "INICIAR MISIÓN", viewRank: "VER RANKING", hudData: "DATOS:", hudLives: "VIDAS:",
        leaderTitle: "🏆 SALÓN DE LA FAMA", closeBtn: "CERRAR", missionFailed: "MISIÓN FALLIDA",
        dataRecovered: "DATOS RECUPERADOS:", saveBtn: "SUBIR A FIREBASE", playAgain: "REINTENTAR",
        errorName: "¡Agente, ingresa tu ID!", errorExists: "¡Este nombre ya está registrado en la base de datos! Elige otro."
    }
};

// ==========================================
// 2. VARIABLES GLOBALES Y REFERENCIAS
// ==========================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let isPlaying = false;
let score = 0; let lives = 3; let difficulty = 1; let gameSpeed = 5;
let currentPlayer = "";
let globalLeaderboard = {}; // Almacena toda la base de datos

let platforms = []; let barrels = []; let bugs = []; let collectibles = []; let particles = [];
let keys = {};

const player = { x: 100, y: 0, w: 40, h: 40, dy: 0, gravity: 0.8, jumpForce: -14, grounded: false };

// ==========================================
// 3. INICIALIZACIÓN
// ==========================================
window.onload = () => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    fetchWorldRecord(); // Descarga la DB al iniciar
    applyLanguage();

    window.addEventListener('keydown', e => { keys[e.code] = true; });
    window.addEventListener('keyup', e => { keys[e.code] = false; });
    window.addEventListener('touchstart', (e) => { if(isPlaying && e.target.tagName !== 'BUTTON') jump(); });

    document.getElementById('langToggle').onclick = toggleLanguage;
    document.getElementById('startBtn').onclick = startGame;
    document.getElementById('openRankBtn').onclick = openRankings;
    document.getElementById('closeRankBtn').onclick = () => document.getElementById('rankModal').classList.add('hidden');
    document.getElementById('restartBtn').onclick = () => location.reload();
    document.getElementById('saveScoreBtn').onclick = saveToFirebase;

    // Selector Dificultad (Cambia el líder dinámicamente)
    document.querySelectorAll('.diff-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            difficulty = parseInt(e.target.getAttribute('data-diff'));
            updateTopAgentDisplay(); // Refresca la barra superior
        });
    });
};

function resizeCanvas() { canvas.width = 800; canvas.height = 500; }
function jump() { if (player.grounded) { player.dy = player.jumpForce; player.grounded = false; } }

// ==========================================
// 4. IDIOMAS
// ==========================================
function toggleLanguage() { currentLang = currentLang === 'en' ? 'es' : 'en'; applyLanguage(); }

function applyLanguage() {
    const t = i18n[currentLang];
    document.getElementById('wrText').innerText = t.wrText;
    document.getElementById('instTitle').innerText = t.instTitle;
    document.getElementById('instText').innerText = t.instText;
    document.getElementById('instEs').innerText = t.instEs;
    document.getElementById('controlsText').innerText = t.controlsText;
    document.getElementById('enterNameText').innerText = t.enterName;
    document.getElementById('diffText').innerText = t.diffText;
    document.getElementById('startBtn').innerText = t.start;
    document.getElementById('openRankBtn').innerText = t.viewRank;
    document.getElementById('hudDataText').innerText = t.hudData;
    document.getElementById('hudLivesText').innerText = t.hudLives;
    document.getElementById('closeRankBtn').innerText = t.closeBtn;
    document.getElementById('gameOverTitle').innerText = t.missionFailed;
    document.getElementById('finalScoreText').innerText = t.dataRecovered;
    document.getElementById('saveScoreBtn').innerText = t.saveBtn;
    document.getElementById('restartBtn').innerText = t.playAgain;
    updateTopAgentDisplay();
}

// ==========================================
// 5. BASE DE DATOS Y RANKINGS (NUEVA LÓGICA)
// ==========================================
async function fetchWorldRecord() {
    try {
        const res = await fetch(FIREBASE_URL);
        const data = await res.json();
        if(data) globalLeaderboard = data;
        updateTopAgentDisplay();
    } catch(e) { console.log("No internet for records"); }
}

// Actualiza el mejor jugador dependiendo de la dificultad seleccionada
function updateTopAgentDisplay() {
    const diffStr = difficulty === 1 ? 'EASY' : difficulty === 2 ? 'NORMAL' : 'HARD';
    const colorClass = difficulty === 1 ? 'neon-green' : difficulty === 2 ? 'neon-yellow' : 'neon-red';

    // Filtra los jugadores de la dificultad actual
    const filtered = Object.values(globalLeaderboard)
        .filter(r => r.diff === diffStr)
        .sort((a,b) => b.score - a.score);

    const nameEl = document.getElementById('topAgentName');
    const scoreEl = document.getElementById('topAgentScore');
    
    // Cambia los colores dinámicamente
    nameEl.className = colorClass;
    scoreEl.className = colorClass;

    if (filtered.length > 0) {
        nameEl.innerText = filtered[0].name;
        scoreEl.innerText = filtered[0].score;
    } else {
        nameEl.innerText = "---";
        scoreEl.innerText = "0";
    }
}

function openRankings() {
    const list = document.getElementById('topScoresList');
    const diffStr = difficulty === 1 ? 'EASY' : difficulty === 2 ? 'NORMAL' : 'HARD';
    document.getElementById('leaderTitle').innerText = `${i18n[currentLang].leaderTitle} [${diffStr}]`;
    document.getElementById('rankModal').classList.remove('hidden');

    const filtered = Object.values(globalLeaderboard).filter(r => r.diff === diffStr).sort((a,b) => b.score - a.score).slice(0, 7);

    list.innerHTML = "";
    if (filtered.length > 0) {
        filtered.forEach((s, i) => {
            let li = document.createElement('li');
            li.innerHTML = `<span class="neon-yellow">#${i+1} ${s.name}</span> <span class="neon-cyan">${s.score}</span>`;
            list.appendChild(li);
        });
    } else {
        list.innerHTML = "<li>No agents found in this sector.</li>";
    }
}

// ==========================================
// 6. MOTOR DEL JUEGO
// ==========================================
function startGame() {
    const nameInput = document.getElementById('playerName').value.trim().toUpperCase();
    if (nameInput === "") return alert(i18n[currentLang].errorName);

    // NUEVO: Validación de Nombre Único en la Base de Datos
    const nameExists = Object.values(globalLeaderboard).some(r => r.name === nameInput);
    if(nameExists) {
        return alert(i18n[currentLang].errorExists);
    }

    currentPlayer = nameInput;
    document.getElementById('finalAgentName').innerText = "AGENT: " + currentPlayer;

    score = 0; lives = 4 - difficulty; gameSpeed = 5 + (difficulty * 2);
    player.y = 100; player.dy = 0;
    platforms = [{ x: 0, y: 400, w: 800, h: 100 }];
    barrels = []; bugs = []; collectibles = []; particles = [];

    document.getElementById('startScreen').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    
    let bgMusic = document.getElementById('bgMusic');
    bgMusic.volume = 0.4; bgMusic.play().catch(() => {});

    isPlaying = true; updateHUD(); requestAnimationFrame(gameLoop);
}

function updateHUD() {
    document.getElementById('scoreDisplay').innerText = score;
    document.getElementById('livesDisplay').innerText = "❤️".repeat(lives);
}

function gameLoop() {
    if (!isPlaying) return;
    update(); draw(); requestAnimationFrame(gameLoop);
}

function update() {
    player.dy += player.gravity; player.y += player.dy;
    if (keys['Space'] || keys['ArrowUp']) jump();

    platforms.forEach(p => p.x -= gameSpeed);
    barrels.forEach(b => b.x -= gameSpeed);
    bugs.forEach(bug => { bug.x -= (gameSpeed + 3); bug.y += Math.sin(Date.now() / 150) * 3; });
    collectibles.forEach(c => c.x -= gameSpeed);

    particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.life -= 0.05; });
    particles = particles.filter(p => p.life > 0);

    player.grounded = false;
    platforms.forEach(p => {
        if (player.x < p.x + p.w && player.x + player.w > p.x && player.y + player.h > p.y && player.y + player.h < p.y + player.dy + 5) {
            player.grounded = true; player.y = p.y - player.h; player.dy = 0;
        }
    });

    barrels.forEach((b, i) => checkDamage(b, barrels, i));
    bugs.forEach((b, i) => checkDamage(b, bugs, i));

    collectibles.forEach((c, i) => {
        if (checkCollision(player, c)) {
            createParticles(c.x + 10, c.y + 10, "yellow");
            collectibles.splice(i, 1);
            score += 50 * difficulty;
            updateHUD();
        }
    });

    if (platforms[platforms.length - 1].x < 800 - (200 * difficulty)) spawnWorld();
    
    platforms = platforms.filter(p => p.x + p.w > 0);
    barrels = barrels.filter(b => b.x + b.w > 0);
    bugs = bugs.filter(b => b.x + b.w > 0);
    collectibles = collectibles.filter(c => c.x + c.w > 0);

    if (player.y > 600) takeDamage();
}

function checkCollision(r1, r2) { return r1.x < r2.x + r2.w && r1.x + r1.w > r2.x && r1.y < r2.y + r2.h && r1.y + r1.h > r2.y; }

function checkDamage(obj, arr, index) {
    if (checkCollision(player, obj)) {
        createParticles(obj.x + obj.w/2, obj.y + obj.h/2, "red");
        arr.splice(index, 1);
        takeDamage();
    }
}

function takeDamage() {
    lives--; updateHUD();
    ctx.fillStyle = "rgba(255, 0, 60, 0.4)"; ctx.fillRect(0, 0, 800, 500);

    if (lives <= 0) {
        isPlaying = false; document.getElementById('bgMusic').pause();
        document.getElementById('gameOverScreen').classList.remove('hidden');
        document.getElementById('finalScore').innerText = score;
    } else {
        player.y = 50; player.dy = 0;
        let safe = platforms.find(p => p.x > player.x);
        if(safe) player.x = safe.x + 20;
    }
}

function spawnWorld() {
    let last = platforms[platforms.length - 1];
    let gap = Math.random() * 150 + (50 * difficulty);
    let w = Math.random() * 250 + 150;
    let y = Math.random() * 100 + 350;
    
    platforms.push({ x: last.x + last.w + gap, y: y, w: w, h: 500 });
    let spawnX = last.x + last.w + gap + (w/2);

    if (Math.random() < 0.4 * difficulty) barrels.push({ x: spawnX, y: y - 40, w: 30, h: 40 });
    else if (Math.random() < 0.3 * difficulty) bugs.push({ x: spawnX + 100, y: y - 100 - Math.random()*50, w: 30, h: 25 });

    if (Math.random() < 0.8) collectibles.push({ x: spawnX - 40, y: y - 80, w: 20, h: 20 });
}

function createParticles(x, y, color) {
    for(let i=0; i<8; i++) particles.push({ x: x, y: y, vx: (Math.random() - 0.5) * 10, vy: (Math.random() - 0.5) * 10, life: 1, color: color });
}

// ==========================================
// 7. RENDERIZADO PIXEL ART
// ==========================================
function drawPixelWallE(x, y) {
    const p = 4; 
    ctx.fillStyle = "#222"; ctx.fillRect(x, y + 6*p, 10*p, 4*p);
    ctx.fillStyle = "#666"; ctx.fillRect(x+p, y + 7*p, 2*p, 2*p); ctx.fillRect(x+7*p, y + 7*p, 2*p, 2*p);
    ctx.fillStyle = "#E5A93A"; ctx.fillRect(x + 2*p, y + 2*p, 6*p, 5*p);
    ctx.fillStyle = "#999"; ctx.fillRect(x + 3*p, y + 3*p, 4*p, 3*p);
    ctx.fillStyle = "#666"; ctx.fillRect(x + 4*p, y + p, 2*p, p);
    ctx.fillStyle = "#999"; ctx.fillRect(x + p, y - p, 3*p, 2*p); ctx.fillRect(x + 6*p, y - p, 3*p, 2*p);
    ctx.fillStyle = "#00F0FF"; ctx.fillRect(x + 2*p, y - 0.5*p, p, p); ctx.fillRect(x + 7*p, y - 0.5*p, p, p);
}

function draw() {
    ctx.fillStyle = "#08080C"; ctx.fillRect(0, 0, 800, 500);
    drawPixelWallE(player.x, player.y);

    platforms.forEach(p => {
        ctx.fillStyle = "#111"; ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeStyle = "#00F0FF"; ctx.lineWidth = 3; ctx.strokeRect(p.x, p.y, p.w, p.h);
    });

    barrels.forEach(b => {
        ctx.fillStyle = "#222"; ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = "#00FF41"; ctx.fillRect(b.x + 10, b.y + 10, 10, 10);
        ctx.shadowBlur = 10; ctx.shadowColor = "#00FF41"; ctx.fillRect(b.x + 12, b.y + 12, 6, 6); ctx.shadowBlur = 0;
    });

    bugs.forEach(b => {
        ctx.fillStyle = "#4A0080"; ctx.fillRect(b.x, b.y + 5, b.w, b.h - 5);
        ctx.fillStyle = "#FF003C"; ctx.fillRect(b.x + 5, b.y + 10, 6, 6);
        ctx.fillStyle = "#FFF"; ctx.fillRect(b.x + 10, b.y + (Math.random()>0.5?0:2), 10, 8);
    });

    collectibles.forEach(c => {
        ctx.fillStyle = "#FFE600";
        ctx.shadowBlur = 15; ctx.shadowColor = "#FFE600";
        ctx.fillRect(c.x, c.y + Math.sin(Date.now() / 150) * 5, c.w, c.h);
        ctx.shadowBlur = 0;
    });

    particles.forEach(p => {
        ctx.fillStyle = p.color; ctx.globalAlpha = p.life; ctx.fillRect(p.x, p.y, 4, 4); ctx.globalAlpha = 1;
    });
}

// ==========================================
// 8. GUARDAR EN FIREBASE
// ==========================================
async function saveToFirebase() {
    let btn = document.getElementById('saveScoreBtn');
    btn.disabled = true; btn.innerText = "UPLOADING...";

    let newRecord = {
        name: currentPlayer,
        score: score,
        diff: difficulty === 1 ? 'EASY' : difficulty === 2 ? 'NORMAL' : 'HARD',
        timestamp: new Date().toISOString()
    };

    try {
        await fetch(FIREBASE_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newRecord) });
        alert(currentLang === 'en' ? "Data uploaded successfully!" : "¡Datos subidos con éxito!");
        location.reload(); 
    } catch (error) {
        alert("Firebase Link Error.");
        btn.disabled = false; btn.innerText = i18n[currentLang].saveBtn;
    }
}