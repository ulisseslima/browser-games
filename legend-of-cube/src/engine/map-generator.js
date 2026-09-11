import { renderMap } from './renderer.js';
import { saveMap, loadMap } from './storage.js';

const TILE_SIZE = 40;
const MAP_WIDTH = 25;
const MAP_HEIGHT = 20;

const ROOM_TEMPLATES = [
    {
        name: 'start_room',
        width: 6, height: 6,
        layout: [
            "WWWWWW",
            "W....W",
            "W....W",
            "W....W",
            "W....W",
            "WWWWWW"
        ]
    },
    {
        name: 'corridor_h',
        width: 6, height: 3,
        layout: [
            "WWWWWW",
            "......",
            "WWWWWW"
        ]
    },
    {
        name: 'corridor_v',
        width: 3, height: 6,
        layout: [
            "W.W",
            "W.W",
            "W.W",
            "W.W",
            "W.W",
            "W.W"
        ]
    },
    {
        name: 'large_room',
        width: 8, height: 8,
        layout: [
            "WWWWWWWW",
            "W......W",
            "W......W",
            "W......W",
            "W......W",
            "W......W",
            "W......W",
            "WWWWWWWW"
        ]
    }
];

export function initializeMap(gameState, targetMapId = null) {
    const mapId = targetMapId || gameState.currentRoomId || 'start';
    console.log(`Initializing map: ${mapId}`);

    let map = loadMap(mapId);

    if (!map) {
        console.log("Generating new map...");
        map = generateProceduralMap();
        map.id = mapId;
        saveMap(mapId, map);
    } else {
        console.log("Loaded existing map.");
    }

    gameState.currentMap = map;
    gameState.currentRoomId = mapId;

    // Update UI
    const roomUi = document.getElementById('room-id');
    if (roomUi) roomUi.innerText = mapId;

    // Set player position if undefined (initial load)
    // For transitions, the caller might want to set position manually based on entry point
    if (gameState.player.x === undefined || targetMapId === 'start') {
        if (map.floors.length > 0) {
            const startTile = map.floors[0];
            gameState.player.x = startTile.x + 4;
            gameState.player.y = startTile.y + 4;
        } else {
            gameState.player.x = 100;
            gameState.player.y = 100;
        }
    }

    renderMap(map);
}

function generateProceduralMap() {
    const map = {
        floors: [],
        walls: [],
        exits: []
    };

    const placedRooms = [];
    const maxRooms = 8;

    for (let i = 0; i < 50; i++) {
        if (placedRooms.length >= maxRooms) break;

        const template = ROOM_TEMPLATES[Math.floor(Math.random() * ROOM_TEMPLATES.length)];
        const gridX = Math.floor(Math.random() * (MAP_WIDTH - template.width));
        const gridY = Math.floor(Math.random() * (MAP_HEIGHT - template.height));

        const room = {
            x: gridX * TILE_SIZE,
            y: gridY * TILE_SIZE,
            w: template.width * TILE_SIZE,
            h: template.height * TILE_SIZE,
            gridX, gridY,
            template
        };

        let overlap = false;
        for (const other of placedRooms) {
            if (rectIntersect(room, other)) {
                overlap = true;
                break;
            }
        }

        if (!overlap) {
            placedRooms.push(room);
            parseTemplateToMap(room, map);
        }
    }
    return map;
}

function rectIntersect(r1, r2) {
    const padding = TILE_SIZE;
    return !(r2.x >= r1.x + r1.w + padding ||
        r2.x + r2.w + padding <= r1.x ||
        r2.y >= r1.y + r1.h + padding ||
        r2.y + r2.h + padding <= r1.y);
}

function parseTemplateToMap(room, map) {
    const layout = room.template.layout;
    for (let y = 0; y < layout.length; y++) {
        for (let x = 0; x < layout[y].length; x++) {
            const char = layout[y][x];
            const posX = room.x + x * TILE_SIZE;
            const posY = room.y + y * TILE_SIZE;

            if (char === 'W') {
                map.walls.push({ x: posX, y: posY, width: TILE_SIZE, height: TILE_SIZE });
            } else if (char === '.') {
                map.floors.push({ x: posX, y: posY, width: TILE_SIZE, height: TILE_SIZE });
            }
        }
    }
}
