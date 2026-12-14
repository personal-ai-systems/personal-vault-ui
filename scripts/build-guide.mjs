// Generate a self-contained Pages directory from the same guide GitHub renders.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { unified } from 'unified';
import parse from 'remark-parse';
import gfm from 'remark-gfm';
import toHtml from 'remark-rehype';
import stringify from 'rehype-stringify';

const source = new URL('../docs/guide/', import.meta.url);
const output = new URL('../out/guide/', import.meta.url);
const processor = unified().use(parse).use(gfm).use(toHtml).use(stringify);
const markdown = await readFile(new URL('README.md', source), 'utf8');
const article = await processor.run(processor.parse(markdown));
const headings = [];
const anchors = new Set();
const images = new Set();
let setupPrompt, section, currentHeading;
function inspect(node) {
  if (node.tagName === 'h2' || (['h3', 'h4'].includes(node.tagName) && ['connect-ai-agents', 'use-cases'].includes(section))) {
    const title = node.children.map(child => child.value).join('');
    const id = title.toLowerCase().replaceAll(' ', '-');
    if (!/^[a-z0-9-]+$/.test(id) || headings.some(item => item.id === id)) {
      throw Error('Expected a unique plain section title: ' + title);
    }
    node.properties.id = id;
    currentHeading = id;
    if (node.tagName === 'h2') section = id;
    const nested = node.tagName !== 'h2';
    const visible = !nested || (node.tagName === 'h3' && id !== 'connect-your-assistant');
    headings.push({ title, id, nested, visible });
  }
  if (node.tagName === 'pre' && currentHeading === 'connect-your-assistant') {
    if (setupPrompt) throw Error('Expected one assistant setup prompt.');
    setupPrompt = node;
    node.properties.id = 'setup-prompt';
  }
  if (node.tagName === 'a') {
    const { href } = node.properties;
    if (href.startsWith('#')) anchors.add(href.slice(1));
    else if (!href.startsWith('https://')) throw Error('Unexpected link: ' + href);
  }
  if (node.tagName === 'img') {
    const { src, alt } = node.properties;
    if (!/^[a-z-]+\.png$/.test(src) || !alt) throw Error('Check guide image: ' + src);
    images.add(src);
  }
  node.children?.forEach(inspect);
}
inspect(article);
if (!setupPrompt) throw Error('Missing assistant setup prompt.');
for (const id of anchors) {
  if (!headings.some(item => item.id === id)) throw Error('Missing section: ' + id);
}
const toc = headings.filter(item => item.visible).map(({ id, title, nested }) => `<a href="#${id}"${nested ? ' class="subsection"' : ''}>${title}</a>`).join('\n');
const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Personal Vault user guide</title>
<style>
* {box-sizing:border-box}
html {scroll-padding-top:24px}
body {margin:auto;max-width:1210px;padding:0 4vw 5rem;font:17px/1.65 system-ui,sans-serif;color:#1e293b;background:#fff}
header {display:flex;align-items:center;gap:13px;border-bottom:1px solid #dce2eb;padding:20px 0;font-weight:600}
header b {background:#21488e;color:white;padding:6px 10px;border-radius:10px;font-size:16px}
header a {margin-left:auto;font-size:14px}
.layout {display:grid;grid-template-columns:235px minmax(0,1fr);gap:6%;padding-top:38px}
nav {position:sticky;top:24px;align-self:start;max-height:calc(100vh - 48px);overflow:auto;font-size:14px}
nav a {display:block;text-decoration:none;padding:6px 10px;color:#384965;border-radius:6px}
nav a.subsection {margin-left:16px;border-left:2px solid #dce2eb;padding:4px 12px;border-radius:0 6px 6px 0}
nav a:hover,nav a:focus {background:#edf3ff;color:#143f9e}
h1,h2,h3 {color:#14243e;line-height:1.2;text-wrap:balance}
h1 {font-size:clamp(2rem,4.5vw,3rem);letter-spacing:-.04em;margin:0}
h1+p {font-size:1.2rem;color:#455674}
h2 {margin-top:2.3em;padding-top:1.2em;border-top:1px solid #dce2eb;letter-spacing:-.025em}
h3 {margin-top:1.6em}
h4 {font-size:1.05em;color:#14243e;margin:1.6em 0 .5em}
a {color:#164bad;text-underline-offset:3px}
img {display:block;width:100%;height:auto;border-radius:10px;margin:24px auto}
li {margin-block:8px}
ol,ul {padding-left:1.45em}
blockquote {border-left:4px solid #426dc6;background:#f1f6ff;margin:1em 0;padding:1px 20px}
main {overflow-wrap:anywhere}
code {font-size:.91em;background:#eef2f9;padding:.1em .25em;border-radius:4px}
pre {padding:16px 20px;background:#13243e;color:#f2f6ff;border-radius:10px;white-space:pre-wrap;overflow-wrap:anywhere}
pre code {color:inherit;background:none;padding:0}
.setup-actions {display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.setup-actions button {background:#21488e;color:white;border:none;border-radius:8px;padding:10px 16px;font:inherit;font-weight:600;cursor:pointer}
.setup-actions button:hover {background:#143f9e}
.setup-actions button:focus-visible {outline:3px solid #21488e;outline-offset:3px}
.setup-actions span {font-size:.9rem;color:#384965}
details {margin:12px 0 18px}
summary {cursor:pointer;color:#164bad}
#setup-prompt {font-size:.9rem;white-space:pre-wrap;user-select:all}
@media print {.setup-actions{display:none} details:not([open]) > pre{display:block}}
table {width:100%;border-collapse:collapse;font-size:.92em}
td,th {text-align:left;vertical-align:top;padding:.65em;border:1px solid #dae1ec}
th {background:#f1f5fa}
@media(max-width:840px) {.layout{display:block;padding-top:24px}nav{display:none}body{font-size:16px}td,th{padding:.4em}}
@media print {header,nav {display:none}.layout{display:block}h2,h3{break-after:avoid}img,pre,tr{break-inside:avoid}}
</style>
</head>
<body>
<header><b>PV</b>Personal Vault<a href="https://github.com/personal-ai-systems/personal-vault-ui">GitHub ↗</a></header>
<div class="layout">
<nav aria-label="Guide sections">${toc}</nav>
<main>${processor.stringify(article)}</main>
</div>
<script>
const promptBlock = document.getElementById('setup-prompt');
const actions = document.createElement('div');
actions.className = 'setup-actions';
const copyButton = document.createElement('button');
copyButton.type = 'button';
copyButton.textContent = 'Copy setup prompt';
const feedback = document.createElement('span');
feedback.setAttribute('role', 'status');
actions.append(copyButton, feedback);
const details = document.createElement('details');
const summary = document.createElement('summary');
summary.textContent = 'Read the setup prompt';
promptBlock.before(actions, details);
details.append(summary, promptBlock);
copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(promptBlock.textContent.trim());
    feedback.textContent = 'Copied. Paste into Codex or Claude Code.';
  } catch {
    details.open = true;
    const range = document.createRange();
    range.selectNodeContents(promptBlock);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    feedback.textContent = 'Copy the selected text with ⌘C or Ctrl+C.';
  }
});
</script>
</body></html>`;
await mkdir(output, {recursive:true});
for (const name of images) {
  await writeFile(new URL(name, output), await readFile(new URL(name, source)));
}
await writeFile(new URL('index.html', output), page);
console.log(`Built out/guide/index.html with ${headings.length} sections and ${images.size} screenshots.`);
