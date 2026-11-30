const SIZE = 4;

const boardEl = document.getElementById('board');
const scoreEl = document.getElementById('score');

let grid = createEmptyGrid();
let score = 0;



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



function startGame() {
    grid = createEmptyGrid();
    score = 0;

    // В начале игры на поле 1-3 случайные плитки
    const startTiles = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < startTiles; i++) addRandomTile();

    renderTiles();
}


/* Запуск*/

createBoardCells();
startGame();