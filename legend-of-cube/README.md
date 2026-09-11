# Legend of Cube 🟩

A 2D web-based RPG game engine built with **JavaScript**, **SVG rendering**, and **Vite**.

---

## 📋 Table of Contents

- [Prerequisites](#-prerequisites)
- [Getting Started](#-getting-started)
- [Running the Game](#-running-the-game)
- [Running & Debugging in VS Code](#-running--debugging-in-vs-code)
- [Available Scripts](#-available-scripts)
- [Generating Sprites (Optional)](#-generating-sprites-optional)
- [Project Structure](#-project-structure)

---

## ⚙️ Prerequisites

Before running the game, ensure you have the following installed on your system:

- [Node.js](https://nodejs.org/) (version 18 or higher recommended)
- [npm](https://www.npmjs.com/) (included with Node.js)

---

## 🚀 Getting Started

1. **Clone or navigate to the project directory:**
   ```bash
   cd legend-of-cube
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

---

## 🎮 Running the Game

### Development Mode

To start the Vite development server with Hot Module Replacement (HMR):

```bash
npm run dev
```

Once started, open your browser and navigate to:
```
http://localhost:5173
```

---

## 💻 Running & Debugging in VS Code

This repository includes pre-configured VS Code settings in `.vscode/launch.json` and `.vscode/tasks.json` for seamless one-click debugging.

### Steps to Run from VS Code:

1. Open the project folder in **Visual Studio Code**.
2. Press `Ctrl+Shift+D` (or `Cmd+Shift+D` on macOS) to open the **Run & Debug** panel.
3. In the configuration dropdown at the top, select one of the following options:
   - **Launch Chrome against localhost** *(Recommended)*
   - **Launch Edge against localhost**
4. Press **F5** or click the green **Start Debugging** arrow.

> **Note:** VS Code will automatically start the background task (`npm run dev`) and open the browser once the dev server is ready. You can set breakpoints directly in your JavaScript files (e.g., inside `src/main.js` or `src/engine/`).

---

## 🛠️ Available Scripts

In the project directory, you can run:

| Command | Description |
|---|---|
| `npm run dev` | Starts the Vite dev server at `http://localhost:5173`. |
| `npm run build` | Builds the optimized production bundle into the `dist/` directory. |
| `npm run preview` | Serves the production build locally to test before deployment. |
| `node scripts/generate-sprite.js` | Interactive script to generate RPG pixel-art sprites via OpenAI's DALL-E 3 API. |

---

## 🎨 Generating Sprites (Optional)

The project includes an AI-assisted sprite generator script:

```bash
node scripts/generate-sprite.js
```

### Requirements for Sprite Generation:
- An **OpenAI API Key** with access to DALL-E 3.
- Either set `OPENAI_API_KEY` in your environment (or inside `.env`) or enter it when prompted by the script.
- Generated sprites are automatically saved to `src/assets/sprites/`.

---

## 📁 Project Structure

```
legend-of-cube/
├── .vscode/
│   ├── launch.json       # VS Code debugging configurations
│   └── tasks.json        # Background tasks (runs `npm run dev`)
├── index.html            # Main HTML document & SVG container
├── package.json          # Dependencies & scripts
├── public/               # Static public assets
├── scripts/
│   └── generate-sprite.js# AI sprite generator CLI tool
└── src/
    ├── engine/           # Core game engine logic
    │   ├── input.js      # Key listener & input handling
    │   ├── loop.js       # Main game tick & update loop
    │   ├── map-generator.js # Procedural dungeon/room generation
    │   ├── renderer.js   # SVG element rendering
    │   └── storage.js    # Save/load game state
    ├── main.js           # Main application entry point
    └── style.css         # Game styling & layout
```
