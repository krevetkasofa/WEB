const SIZE = 4;

const boardEl = document.getElementById('board');
const scoreEl = document.getElementById('score');
const gameOverEl = document.getElementById('game-over');
const gameOverMessageEl = document.getElementById('game-over-message');
const controlsEl = document.getElementById('controls');
const restartBtn = document.getElementById('restart-btn');
const gameOverRestartBtn = document.getElementById('game-over-restart-btn');
const undoBtn = document.getElementById('undo-btn');
const leaderboardBtn = document.getElementById('leaderboard-btn');
const leaderboardModal = document.getElementById('leaderboard-modal');
const closeLeaderboardBtn = document.getElementById('close-leaderboard-btn');
const leaderboardBody = document.getElementById('leaderboard-body');
const saveFormEl = document.getElementById('save-form');
const playerNameInput = document.getElementById('player-name');
const saveBtn = document.getElementById('save-btn');



let grid = createEmptyGrid();
let score = 0;
let isGameOver = false;
let isRecordSaved = false;
let isLeaderboardOpen = false;
let previousState = null;



function createEmptyGrid() {
    return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
}

function createBoardCells() {
    for (let i = 0; i < SIZE * SIZE; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        boardEl.appendChild(cell);
    }
}



function getEmptyCells() {
    const cells = [];
    for (let row = 0; row < SIZE; row++) {
        for (let col = 0; col < SIZE; col++) {
            if (grid[row][col] === 0) cells.push({ row, col });
        }
    }
    return cells;
}

function randomTileValue() {
    return Math.random() < 0.9 ? 2 : 4;
}

function addRandomTile() {
    const emptyCells = getEmptyCells();
    if (emptyCells.length === 0) return false;
    const { row, col } = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    grid[row][col] = randomTileValue();
    return true;
}


function renderTiles() {
    boardEl.querySelectorAll('.tile').forEach((tile) => tile.remove());

    for (let row = 0; row < SIZE; row++) {
        for (let col = 0; col < SIZE; col++) {
            const value = grid[row][col];
            if (value === 0) continue;

            const tile = document.createElement('div');
            tile.className = 'tile';
            tile.style.setProperty('--x', col);
            tile.style.setProperty('--y', row);

            const inner = document.createElement('div');
            inner.className = 'tile-inner';
            inner.dataset.value = value;
            inner.textContent = value;

            tile.appendChild(inner);
            boardEl.appendChild(tile);
        }
    }
}


function slideLine(line) {
  const tiles = line.filter((value) => value !== 0);
  let gained = 0;

  while (true) {
    const i = tiles.findIndex(
      (value, index) => index < tiles.length - 1 && value === tiles[index + 1]
    );
    if (i === -1) break;

    tiles[i] *= 2;
    gained += tiles[i];
    tiles.splice(i + 1, 1);
  }

  while (tiles.length < SIZE) tiles.push(0);
  return { line: tiles, gained };
}

function getLineCoords(index, direction) {
  const coords = [];
  for (let k = 0; k < SIZE; k++) {
    switch (direction) {
      case 'left':  coords.push([index, k]); break;
      case 'right': coords.push([index, SIZE - 1 - k]); break;
      case 'up':    coords.push([k, index]); break;
      case 'down':  coords.push([SIZE - 1 - k, index]); break;
    }
  }
  return coords;
}

function move(direction) {
  let moved = false;
  let gained = 0;

  for (let i = 0; i < SIZE; i++) {
    const coords = getLineCoords(i, direction);
    const oldLine = coords.map(([row, col]) => grid[row][col]);
    const result = slideLine(oldLine);

    coords.forEach(([row, col], k) => {
      grid[row][col] = result.line[k];
    });

    gained += result.gained;
    if (result.line.some((value, k) => value !== oldLine[k])) moved = true;
  }

  return { moved, gained };
}

function canMove() {
  if (getEmptyCells().length > 0) return true;

  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      const value = grid[row][col];
      if (col < SIZE - 1 && value === grid[row][col + 1]) return true;
      if (row < SIZE - 1 && value === grid[row + 1][col]) return true;
    }
  }
  return false;
}

function endGame() {
  isGameOver = true;
  gameOverEl.classList.remove('hidden');
  controlsEl.classList.add('hidden'); // на время сабмита рекорда кнопки скрыты

  if (isRecordSaved) {
    saveFormEl.classList.add('hidden');
    gameOverMessageEl.textContent = 'Ваш рекорд сохранён';
  } else {
    saveFormEl.classList.remove('hidden');
    playerNameInput.value = '';
    gameOverMessageEl.textContent = `Игра окончена! Ваш счёт: ${score}`;
  }
}


function updateScore() {
  scoreEl.textContent = score;
}

function handleMove(direction) {
  if (isGameOver || isLeaderboardOpen) return;

  const snapshot = { grid: cloneGrid(grid), score };

  const { moved, gained } = move(direction);
  if (!moved) return;

  previousState = snapshot;
  score += gained;
  updateScore();

  const newTilesCount = 1 + Math.floor(Math.random() * 2);
  for (let i = 0; i < newTilesCount; i++) addRandomTile();

  renderTiles();

  if (!canMove()) endGame();
  updateUndoButton();
  saveGame();
}


const KEY_DIRECTIONS = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
};

document.addEventListener('keydown', (event) => {
  const direction = KEY_DIRECTIONS[event.key];
  if (!direction) return;

  event.preventDefault(); 
  handleMove(direction);
});


function startGame() {
  isRecordSaved = false;
  isGameOver = false;
  previousState = null;
  gameOverEl.classList.add('hidden');
  controlsEl.classList.remove('hidden');

  grid = createEmptyGrid();
  score = 0;

  const startTiles = 1 + Math.floor(Math.random() * 3);
  for (let i = 0; i < startTiles; i++) addRandomTile();

  updateScore();
  renderTiles();
  updateUndoButton();
  saveGame();
}

restartBtn.addEventListener('click', startGame);
gameOverRestartBtn.addEventListener('click', startGame);


function cloneGrid(source) {
  return source.map((row) => [...row]);
}

function updateUndoButton() {
  undoBtn.disabled = isGameOver || previousState === null;
}

function undo() {
  if (isGameOver || previousState === null) return;

  grid = cloneGrid(previousState.grid);
  score = previousState.score;
  previousState = null;

  updateScore();
  renderTiles();
  updateUndoButton();
  saveGame();
}

undoBtn.addEventListener('click', undo);


const STORAGE_KEY = 'game2048-state';

function saveGame() {
  const state = { grid, score, isGameOver, isRecordSaved, previousState };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('Не удалось сохранить игру', error);
  }
}

function isValidGrid(value) {
  return (
    Array.isArray(value) &&
    value.length === SIZE &&
    value.every(
      (row) =>
        Array.isArray(row) &&
        row.length === SIZE &&
        row.every((cell) => Number.isInteger(cell) && cell >= 0)
    )
  );
}

function loadGame() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;

    const state = JSON.parse(raw);
    if (!isValidGrid(state.grid)) return false;

    grid = state.grid;
    score = Number.isInteger(state.score) ? state.score : 0;
    previousState = isValidGrid(state.previousState && state.previousState.grid)
      ? state.previousState
      : null;

    updateScore();
    renderTiles();

    isRecordSaved = Boolean(state.isRecordSaved);

    if (state.isGameOver) {
      endGame();
    } else {
      isGameOver = false;
      gameOverEl.classList.add('hidden');
      controlsEl.classList.remove('hidden');
    }
    updateUndoButton();
    return true;
  } catch (error) {
    return false;
  }
}



const LEADERBOARD_KEY = 'game2048-leaderboard';
const LEADERBOARD_LIMIT = 10;

function getLeaderboard() {
  try {
    const data = JSON.parse(localStorage.getItem(LEADERBOARD_KEY));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return [];
  }
}

function addRecord(name, recordScore) {
  const records = getLeaderboard();
  records.push({ name, score: recordScore, date: Date.now() });

  records.sort((a, b) => b.score - a.score);
  const top = records.slice(0, LEADERBOARD_LIMIT);

  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(top));
  } catch (error) {
    console.warn('Не удалось сохранить рекорд', error);
  }
}

function renderLeaderboard() {
  leaderboardBody.innerHTML = '';
  const records = getLeaderboard();

  if (records.length === 0) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 3;
    cell.textContent = 'Пока нет рекордов';
    row.appendChild(cell);
    leaderboardBody.appendChild(row);
    return;
  }

  records.forEach((record) => {
    const row = document.createElement('tr');
    [
      record.name,
      record.score,
      new Date(record.date).toLocaleString('ru-RU'),
    ].forEach((text) => {
      const cell = document.createElement('td');
      cell.textContent = text; 
      row.appendChild(cell);
    });
    leaderboardBody.appendChild(row);
  });
}

function openLeaderboard() {
  renderLeaderboard();
  isLeaderboardOpen = true;
  leaderboardModal.classList.remove('hidden');
  controlsEl.classList.add('hidden'); 
}

function closeLeaderboard() {
  isLeaderboardOpen = false;
  leaderboardModal.classList.add('hidden');
  if (!isGameOver) controlsEl.classList.remove('hidden');
}

leaderboardBtn.addEventListener('click', openLeaderboard);
closeLeaderboardBtn.addEventListener('click', closeLeaderboard);


function saveRecord() {
  const name = playerNameInput.value.trim();
  if (!name) {
    playerNameInput.focus();
    return;
  }

  addRecord(name, score);
  isRecordSaved = true;

  saveFormEl.classList.add('hidden'); 
  gameOverMessageEl.textContent = 'Ваш рекорд сохранён';
  saveGame();
}

saveBtn.addEventListener('click', saveRecord);
playerNameInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') saveRecord();
});


document.querySelectorAll('.control-btn').forEach((button) => {
  button.addEventListener('click', () => {
    handleMove(button.dataset.direction);
  });
});


const SWIPE_THRESHOLD = 30; 
let touchStartX = 0;
let touchStartY = 0;

boardEl.addEventListener('touchstart', (event) => {
  const touch = event.changedTouches[0];
  touchStartX = touch.clientX;
  touchStartY = touch.clientY;
}, { passive: true });

boardEl.addEventListener('touchend', (event) => {
  const touch = event.changedTouches[0];
  const dx = touch.clientX - touchStartX;
  const dy = touch.clientY - touchStartY;

  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD) return;

  if (Math.abs(dx) > Math.abs(dy)) {
    handleMove(dx > 0 ? 'right' : 'left');
  } else {
    handleMove(dy > 0 ? 'down' : 'up');
  }
}, { passive: true });

/* Запуск*/

createBoardCells();
if (!loadGame()) startGame();