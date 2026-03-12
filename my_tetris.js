const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");


const backgroundMusic = new Audio('./sounds/backgroundmusic.wav');
backgroundMusic.loop = true; 
backgroundMusic.volume = 0.3; 

const BLOCK_SIZE = 24;
const COLS = 10;
const ROWS = 20;

canvas.width = COLS * BLOCK_SIZE;
canvas.height = ROWS * BLOCK_SIZE;

const board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));

const colors = { I: '#00FFFF', O: '#FFFF00', T: '#800080', S: '#00FF00', Z: '#FF0000', J: '#0000FF', L: '#FFA500' };

const sounds = {
    move: new Audio('./sounds/move.wav'),
    rotate: new Audio('./sounds/rotate.wav'),
    drop: new Audio('./sounds/drop.wav'),
    lock: new Audio('./sounds/lock.wav'),
    line: new Audio('./sounds/line.wav'),
    gameover: new Audio('./sounds/gameover.wav')
};

const TETRIMINOS = {
    I: [[[1, 1, 1, 1]], [[1], [1], [1], [1]]],
    O: [[[1, 1], [1, 1]]],
    T: [[[0, 1, 0], [1, 1, 1]], [[1, 0], [1, 1], [1, 0]], [[1, 1, 1], [0, 1, 0]], [[0, 1], [1, 1], [0, 1]]],
    S: [[[0, 1, 1], [1, 1, 0]], [[1, 0], [1, 1], [0, 1]]],
    Z: [[[1, 1, 0], [0, 1, 1]], [[0, 1], [1, 1], [1, 0]]],
    J: [[[1, 0, 0], [1, 1, 1]], [[1, 1], [1, 0], [1, 0]], [[1, 1, 1], [0, 0, 1]], [[0, 1], [0, 1], [1, 1]]],
    L: [[[0, 0, 1], [1, 1, 1]], [[1, 0], [1, 0], [1, 1]], [[1, 1, 1], [1, 0, 0]], [[1, 1], [0, 1], [0, 1]]]
};

let bag = [];
function getBag() {
    const pieces = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
    for (let i = pieces.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
    }
    return pieces;
}

let current = null;
let posX = 4;
let posY = 0;
let currentRotation = 0;
let currentType = '';
let isPaused = false;
let holdPiece = null;
let canHold = true;
let score = 0;
let lines = 0;
let level = 1;

function randomTetrimino() {
    if (bag.length === 0) {
        bag = getBag();
    }
    const key = bag.pop();
    const rotations = TETRIMINOS[key];
    currentType = key;
    currentRotation = 0;
    return { shape: rotations[0], color: colors[key] };
}

function drawBlock(x, y, color, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
    ctx.strokeStyle = '#000';
    ctx.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
    ctx.globalAlpha = 1;
}

function drawGhost() {
    if (!current) return;
    let ghostY = posY;
    while (!collision(posX, ghostY + 1)) {
        ghostY++;
    }
    const shape = current.shape;
    for (let i = 0; i < shape.length; i++) {
        for (let j = 0; j < shape[i].length; j++) {
            if (shape[i][j]) {
                drawBlock(posX + j, ghostY + i, current.color, 0.3);
            }
        }
    }
}

function drawHUD() {
    ctx.fillStyle = '#fff';
    ctx.font = '14px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`Score: ${score}`, 5, 18);
    ctx.fillText(`Lines: ${lines}`, 5, 36);
    ctx.fillText(`Level: ${level}`, 5, 54);
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawHUD();
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            if (board[y][x]) {
                drawBlock(x, y, board[y][x]);
            }
        }
    }
    if (current && !isPaused) drawGhost();
    if (current) {
        const shape = current.shape;
        for (let i = 0; i < shape.length; i++) {
            for (let j = 0; j < shape[i].length; j++) {
                if (shape[i][j]) {
                    drawBlock(posX + j, posY + i, current.color);
                }
            }
        }
    }
    if (isPaused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#fff';
        ctx.font = '30px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', canvas.width / 2, canvas.height / 2);
    }
}

function collision(x, y, shape = null) {
    if (!shape && current) shape = current.shape;
    if (!shape) return true;
    for (let i = 0; i < shape.length; i++) {
        for (let j = 0; j < shape[i].length; j++) {
            if (shape[i][j]) {
                const newX = x + j;
                const newY = y + i;
                if (newX < 0 || newX >= COLS || newY >= ROWS) return true;
                if (newY >= 0 && board[newY][newX]) return true;
            }
        }
    }
    return false;
}

function rotate() {
    if (isPaused || !current) return;
    const rotations = TETRIMINOS[currentType];
    const nextRotation = (currentRotation + 1) % rotations.length;
    const nextShape = rotations[nextRotation];
    if (!collision(posX, posY, nextShape)) {
        currentRotation = nextRotation;
        current.shape = nextShape;
        sounds.rotate.play();
    }
}

function rotateCCW() {
    if (isPaused || !current) return;
    const rotations = TETRIMINOS[currentType];
    const nextRotation = (currentRotation - 1 + rotations.length) % rotations.length;
    const nextShape = rotations[nextRotation];
    if (!collision(posX, posY, nextShape)) {
        currentRotation = nextRotation;
        current.shape = nextShape;
        sounds.rotate.play();
    }
}

function clearLines() {
    let linesCleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every(cell => cell !== 0)) {
            board.splice(y, 1);
            board.unshift(Array(COLS).fill(0));
            linesCleared++;
            y++;
        }
    }
    if (linesCleared > 0) {
        lines += linesCleared;
        const lineScores = [0, 100, 300, 500, 800];
        score += lineScores[linesCleared] * level;
        level = Math.floor(lines / 5) + 1;
        sounds.line.play();
    }
    return linesCleared;
}

function merge() {
    if (!current) return;
    const shape = current.shape;
    for (let i = 0; i < shape.length; i++) {
        for (let j = 0; j < shape[i].length; j++) {
            if (shape[i][j]) {
                board[posY + i][posX + j] = current.color;
            }
        }
    }
    clearLines();
    sounds.lock.play();
}

function newPiece() {
    current = randomTetrimino();
    posX = 4;
    posY = 0;
    canHold = true;
    if (collision(posX, posY)) {
        endGame();
    }
}

function drop() {
    if (isPaused || !current) return;
    if (!collision(posX, posY + 1)) {
        posY++;
    } else {
        merge();
        newPiece();
    }
    draw();
}

function hardDrop() {
    if (isPaused || !current) return;
    while (!collision(posX, posY + 1)) {
        posY++;
    }
    merge();
    newPiece();
    draw();
}

function hold() {
    if (isPaused || !canHold || !current) return;
    if (holdPiece === null) {
        holdPiece = currentType;
        current = randomTetrimino();
    } else {
        const temp = holdPiece;
        holdPiece = currentType;
        const rotations = TETRIMINOS[temp];
        currentType = temp;
        currentRotation = 0;
        current = { shape: rotations[0], color: colors[temp] };
    }
    posX = 4;
    posY = 0;
    canHold = false;
    draw();
}

function togglePause() {
    isPaused = !isPaused;
    if (isPaused) {
        backgroundMusic.pause();
    } else if (current) {
        backgroundMusic.play().catch(() => {});
    }
    draw();
}

function endGame() {
    clearInterval(gameInterval);
    backgroundMusic.pause();
    backgroundMusic.currentTime = 0;
    sounds.gameover.play();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = '30px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2);

    current = null;


    setTimeout(() => {
        alert("Game Over! Score: " + score);
        location.reload();
    }, 100);
}

document.addEventListener('keydown', (e) => {
    if (backgroundMusic.paused && !isPaused && current) {
        backgroundMusic.play().catch(() => {});
    }
    if (!current) return;
    if (e.key === 'ArrowLeft' && !isPaused && !collision(posX - 1, posY)) {
        posX--;
        sounds.move.play();
    }
    if (e.key === 'ArrowRight' && !isPaused && !collision(posX + 1, posY)) {
        posX++;
        sounds.move.play();
    }
    if (e.key === 'ArrowDown' && !isPaused) {
        drop();
    }
    if (e.key === 'ArrowUp' || e.key === 'x' || e.key === 'X') {
        rotate();
    }
    if (e.key === 'z' || e.key === 'Z' || e.key === 'Control') {
        rotateCCW();
    }
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape' || e.key === 'F1') {
        e.preventDefault();
        togglePause();
    }
    if (e.key === ' ') {
        e.preventDefault();
        hardDrop();
        sounds.drop.play();
    }
    if (e.key === 'c' || e.key === 'C' || e.key === 'Shift') {
        hold();
    }
    draw();
});

current = randomTetrimino();
let gameInterval = setInterval(drop, 1000);
draw();