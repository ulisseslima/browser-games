import { render } from './renderer.js';

let lastTime = 0;

export function startGameLoop(gameState) {
    function loop(timestamp) {
        const deltaTime = timestamp - lastTime;
        lastTime = timestamp;

        update(gameState, deltaTime);
        render(gameState);

        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
}

function update(gameState, dt) {
    const { player, input } = gameState;
    if (!input) return;

    // --- X Axis Movement ---
    if (input.isDown('ArrowLeft') || input.isDown('a')) player.x -= player.speed;
    if (input.isDown('ArrowRight') || input.isDown('d')) player.x += player.speed;

    // Bounds Check X
    player.x = Math.max(0, Math.min(1000 - player.width, player.x));

    // Collision Check X
    if (gameState.currentMap && checkWallCollisions(player, gameState.currentMap.walls)) {
        // Revert X
        if (input.isDown('ArrowLeft') || input.isDown('a')) player.x += player.speed;
        if (input.isDown('ArrowRight') || input.isDown('d')) player.x -= player.speed;
    }

    // --- Y Axis Movement ---
    if (input.isDown('ArrowUp') || input.isDown('w')) player.y -= player.speed;
    if (input.isDown('ArrowDown') || input.isDown('s')) player.y += player.speed;

    // Bounds Check Y
    player.y = Math.max(0, Math.min(800 - player.height, player.y));

    // Collision Check Y
    if (gameState.currentMap && checkWallCollisions(player, gameState.currentMap.walls)) {
        // Revert Y
        if (input.isDown('ArrowUp') || input.isDown('w')) player.y += player.speed;
        if (input.isDown('ArrowDown') || input.isDown('s')) player.y -= player.speed;
    }

    // Check for Map Exit (Screen Boundaries)
    checkMapTransition(gameState);
}

function checkMapTransition(gameState) {
    const { player } = gameState;
    let nextMap = null;
    let newPlayerX = player.x;
    let newPlayerY = player.y;

    if (player.x <= 0) {
        nextMap = generateNeighborId(gameState.currentRoomId, 'left');
        newPlayerX = 1000 - player.width - 10;
    } else if (player.x >= 1000 - player.width) {
        nextMap = generateNeighborId(gameState.currentRoomId, 'right');
        newPlayerX = 10;
    } else if (player.y <= 0) {
        nextMap = generateNeighborId(gameState.currentRoomId, 'up');
        newPlayerY = 800 - player.height - 10;
    } else if (player.y >= 800 - player.height) {
        nextMap = generateNeighborId(gameState.currentRoomId, 'down');
        newPlayerY = 10;
    }

    if (nextMap) {
        player.x = newPlayerX;
        player.y = newPlayerY;

        // Dynamic import to avoid circular dependency if possible, or just expect it globally? 
        // Ideally loop.js shouldn't depend on map-generator. 
        // But for simplicity in this small project:
        import('./map-generator.js').then(module => {
            module.initializeMap(gameState, nextMap);
        });
    }
}

function generateNeighborId(currentId, direction) {
    // Simple coordinate based ID system: "x,y"
    // e.g. start is "0,0"
    let [x, y] = (currentId === 'start' ? "0,0" : currentId).split(',').map(Number);

    if (direction === 'left') x--;
    if (direction === 'right') x++;
    if (direction === 'up') y--;
    if (direction === 'down') y++;

    return `${x},${y}`;
}

function checkWallCollisions(player, walls) {
    for (const wall of walls) {
        if (rectIntersect(player, wall)) {
            return true;
        }
    }
    return false;
}

function rectIntersect(r1, r2) {
    return !(r2.x >= r1.x + r1.width ||
        r2.x + r2.width <= r1.x ||
        r2.y >= r1.y + r1.height ||
        r2.y + r2.height <= r1.y);
}
