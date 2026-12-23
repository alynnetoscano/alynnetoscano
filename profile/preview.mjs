import { readFile, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const md = await readFile(new URL('README.md', root), 'utf8');
async function view(mode) {
  let html = md.replace(/<source[^>]*>/g, '').replace(/<a href=/g, '<a target="_blank" rel="noopener" href=');
  for (const [all, id] of [...html.matchAll(/src="profile\/cards\/([\w-]+)-light\.svg"/g)])
    html = html.replace(all, `src="data:image/svg+xml;base64,${(await readFile(new URL(`profile/cards/${id}-${mode}.svg`, root))).toString('base64')}"`);
  return `<section class="${mode}">${html}</section>`;
}
await writeFile(new URL('preview.html', root), `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Prévia do README</title>
<style>body{margin:0;background:#888;font-family:system-ui,sans-serif}nav{padding:12px;text-align:center}button{padding:8px 18px;margin:0 4px}section{max-width:846px;margin:0 auto;padding:16px;background:#fff}section.dark{background:#0d1117;display:none}p{margin:0 0 8px;text-align:center}img{max-width:100%}body.d .dark{display:block}body.d .light{display:none}</style>
<body><nav><button onclick="document.body.className=''">Claro</button><button onclick="document.body.className='d'">Escuro</button></nav>${await view('light')}${await view('dark')}`);
console.log('preview.html criado');
