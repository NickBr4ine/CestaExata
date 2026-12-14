import { readFile, mkdir, writeFile } from 'node:fs/promises';

const read = name => readFile(name, 'utf8');
const html = await read('index.html');
const notice = '<!--\n' + (await read('LICENSE')).trimEnd() + '\n-->';
const css = await read('src/style.css');
const solver = (await read('src/solver.js')).replace(/^export function /gm, 'function ');
const app = (await read('src/app.js')).replace(/^import .* from '.\/solver.js';$/m, '');

await mkdir('dist', { recursive: true });
await writeFile('dist/index.html', html
  .replace('</head>', () => notice + '\n</head>')
  .replace('<link rel="stylesheet" href="src/style.css">', () => `<style>\n${css}\n</style>`)
  .replace('<script type="module" src="src/app.js"></script>',
    () => `<script type="module">\n${solver}\n${app}\n</script>`));

// Keep a download ready for people who do not use Node.js.
if (process.argv.includes('--portable')) {
  await mkdir('docs', { recursive: true });
  await writeFile('docs/CestaExata.html', await read('dist/index.html'));
}
