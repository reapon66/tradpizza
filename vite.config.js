import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

/** No computador, /demo sem a barra final abre igual ao GitHub Pages. */
const barraNoDemo = {
  name: 'barra-no-demo',
  configureServer: (s) => { s.middlewares.use(comBarra); },
  configurePreviewServer: (s) => { s.middlewares.use(comBarra); },
};
function comBarra(req, res, seguir) {
  if (!/^\/demo(\?|$)/.test(req.url)) return seguir();
  res.writeHead(302, { Location: req.url.replace('/demo', '/demo/') }).end();
}

export default defineConfig({
  // Caminhos relativos: funciona em usuario.github.io/qualquer-repositorio/
  base: './',
  plugins: [barraNoDemo],
  build: {
    target: 'es2022', chunkSizeWarningLimit: 900,
    rolldownOptions: { input: ['index.html', 'demo/index.html'].map((p) => fileURLToPath(new URL(p, import.meta.url))) },
  },
});
