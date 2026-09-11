export function saveMap(mapId, mapData) {
    try {
        const stored = JSON.parse(localStorage.getItem('legend_maps') || '{}');
        stored[mapId] = mapData;
        localStorage.setItem('legend_maps', JSON.stringify(stored));
        console.log(`Saved map ${mapId}`);
    } catch (e) {
        console.error("Failed to save map", e);
    }
}

export function loadMap(mapId) {
    try {
        const stored = JSON.parse(localStorage.getItem('legend_maps') || '{}');
        return stored[mapId] || null;
    } catch (e) {
        console.error("Failed to load map", e);
        return null;
    }
}
