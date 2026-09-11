const svgMapLayer = document.getElementById('map-layer');
const svgEntityLayer = document.getElementById('entity-layer');

let playerElement = null;

export function render(gameState) {
    if (!playerElement) {
        // Create player element once
        if (gameState.player.sprite) {
            playerElement = document.createElementNS("http://www.w3.org/2000/svg", "image");
            playerElement.setAttribute("href", gameState.player.sprite);
        } else {
            playerElement = document.createElementNS("http://www.w3.org/2000/svg", "rect");
            playerElement.setAttribute("fill", gameState.player.color);
            playerElement.setAttribute("stroke", "#fff");
            playerElement.setAttribute("stroke-width", "2");
        }
        playerElement.setAttribute("width", gameState.player.width);
        playerElement.setAttribute("height", gameState.player.height);

        svgEntityLayer.appendChild(playerElement);
    }

    // Update player position
    playerElement.setAttribute("x", gameState.player.x);
    playerElement.setAttribute("y", gameState.player.y);
}

export function renderMap(mapData) {
    svgMapLayer.innerHTML = ''; // Clear previous map

    // Render floors
    mapData.floors.forEach(floor => {
        const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        rect.setAttribute("x", floor.x);
        rect.setAttribute("y", floor.y);
        rect.setAttribute("width", floor.width);
        rect.setAttribute("height", floor.height);
        rect.setAttribute("fill", "url(#floor-pattern)");
        svgMapLayer.appendChild(rect);
    });

    // Render walls
    mapData.walls.forEach(wall => {
        const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        rect.setAttribute("x", wall.x);
        rect.setAttribute("y", wall.y);
        rect.setAttribute("width", wall.width);
        rect.setAttribute("height", wall.height);
        rect.setAttribute("fill", "#555");
        rect.setAttribute("stroke", "#222");
        rect.setAttribute("stroke-width", "2");
        svgMapLayer.appendChild(rect);
    });
}
