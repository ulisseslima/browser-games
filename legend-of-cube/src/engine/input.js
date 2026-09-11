const pressedKeys = new Set();

export function setupInput(gameState) {
    window.addEventListener('keydown', (e) => {
        pressedKeys.add(e.key);
    });

    window.addEventListener('keyup', (e) => {
        pressedKeys.delete(e.key);
    });

    gameState.input = {
        isDown: (key) => pressedKeys.has(key)
    };
}
