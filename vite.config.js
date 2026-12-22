import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
  const isProd = mode === 'production';

  return {
    root: 'src', // тека з точкою входу index.html
    base: './', // відносні посилання: сайт працює з будь-якої теки
    envDir: '..', // файли .env лежать у корені проєкту

    resolve: {
      alias: { '@': resolve(import.meta.dirname, 'src') },
    },

    css: {
      devSourcemap: true, // у DevTools видно рядок SCSS, а не CSS
    },

    server: {
      port: 5173,
      open: true,
      proxy: {
        // /api/users -> https://jsonplaceholder.typicode.com/users
        '/api': {
          target: 'https://jsonplaceholder.typicode.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },

    build: {
      // збірка без мінімізації потрібна лише для порівняння розмірів
      outDir: isProd ? '../dist' : '../dist-dev',
      emptyOutDir: true,
      minify: isProd,
      sourcemap: true,
      assetsInlineLimit: 4096, // ресурси до 4 КБ вбудовуються в код
    },
  };
});
