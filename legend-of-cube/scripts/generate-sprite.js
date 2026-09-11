import fs from 'fs';
import path from 'path';
import { OpenAI } from 'openai';
import readlineSync from 'readline-sync';
import https from 'https';

// Configuration
const ASSETS_DIR = path.join(process.cwd(), 'src', 'assets', 'sprites');
if (!fs.existsSync(ASSETS_DIR)) {
    fs.mkdirSync(ASSETS_DIR, { recursive: true });
}

console.log("--- Legend of Cube Sprite Generator ---");

// 1. Get API Key
let apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
    apiKey = readlineSync.question('Enter your OpenAI API Key: ', {
        hideEchoBack: true // Mask the key
    });
}

if (!apiKey) {
    console.error("API Key is required to generate sprites.");
    process.exit(1);
}

const openai = new OpenAI({ apiKey });

// 2. Get Sprite Details
const types = ['Hero', 'Monster', 'NPC'];
const typeIndex = readlineSync.keyInSelect(types, 'Select sprite type:');
if (typeIndex === -1) process.exit(0);
const spriteType = types[typeIndex];

const description = readlineSync.question(`Enter description for the ${spriteType}: `);

// 3. Construct Prompt
const prompt = `A 16-bit pixel art top-down RPG sprite of a ${description} (${spriteType}). 
The sprite should be isolated on a pure white background. 
The style should be reminiscent of SNES era RPGs.
Full body view, facing forward.`;

console.log(`\nGenerating ${spriteType}: "${description}"...`);

// 4. Call OpenAI API
async function generateSprite() {
    try {
        const response = await openai.images.generate({
            model: "dall-e-3",
            prompt: prompt,
            n: 1,
            size: "1024x1024",
            response_format: "url",
        });

        const imageUrl = response.data[0].url;
        console.log("Image generated:", imageUrl);

        // 5. Download and Save
        const fileName = `${spriteType.toLowerCase()}_${description.replace(/\s+/g, '_').toLowerCase()}_${Date.now()}.png`;
        const filePath = path.join(ASSETS_DIR, fileName);

        const file = fs.createWriteStream(filePath);
        https.get(imageUrl, function(response) {
            response.pipe(file);
            file.on('finish', function() {
                file.close(() => {
                    console.log(`Sprite saved to: ${filePath}`);
                });
            });
        }).on('error', function(err) {
            fs.unlink(filePath);
            console.error("Error downloading image:", err.message);
        });

    } catch (error) {
        console.error("Error generating sprite:", error.message);
    }
}

generateSprite();
