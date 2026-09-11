import { startGameLoop } from './engine/loop.js';
import { initializeMap } from './engine/map-generator.js';
import { setupInput } from './engine/input.js';

console.log('Legend of Cube starting...');

// Initialize subsystems
const gameState = {
  currentRoomId: null,
  player: {
    x: undefined, // Let map generator set it
    y: undefined,
    width: 32,
    height: 32,
    speed: 4,
    color: '#00ff00',
    sprite: null // Set this to a path like '/src/assets/sprites/hero.png' if it exists
  }
};

setupInput(gameState);
initializeMap(gameState);
startGameLoop(gameState);
