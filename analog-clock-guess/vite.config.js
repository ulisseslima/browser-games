import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the built app also works from file:// inside the Capacitor shell.
  base: './',
  build: {
    target: 'es2022',
  },
  server: {
    allowedHosts: [
      '.ngrok.app',
      '.ngrok-free.app'
    ],
  },
});
