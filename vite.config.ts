import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      base: "/",
      build: {
        rollupOptions: {
          input: {
            main: path.resolve(__dirname, 'index.html'),
            cito: path.resolve(__dirname, 'cito.html'),
            citoInfo: path.resolve(__dirname, 'cito-info.html'),
            citoBetalen: path.resolve(__dirname, 'cito-betalen.html'),
            citoBevestiging: path.resolve(__dirname, 'cito-bevestiging.html'),
            voorwaarden: path.resolve(__dirname, 'voorwaarden.html'),
            herroepen: path.resolve(__dirname, 'herroepen.html'),
          },
        },
      },
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
