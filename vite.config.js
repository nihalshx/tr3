import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

// Replaces <!--@name--> in any page with the contents of partials/name.html
const partials = () => ({
  name: 'html-partials',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) =>
      html.replace(/<!--@([\w-]+)-->/g, (_, n) =>
        fs.readFileSync(path.resolve('partials', `${n}.html`), 'utf8')),
  },
});

const pages = ['index', 'destinations', 'tours', 'tour', 'experiences', 'about', 'contact'];

export default defineConfig({
  base: './',
  plugins: [partials()],
  build: {
    rollupOptions: {
      input: Object.fromEntries(pages.map((p) => [p, path.resolve(`${p}.html`)])),
    },
  },
});
