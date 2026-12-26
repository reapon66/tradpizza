import { defineConfig } from 'vite';

export default defineConfig({
  // Caminhos relativos: funciona em usuario.github.io/qualquer-repositorio/
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
});
