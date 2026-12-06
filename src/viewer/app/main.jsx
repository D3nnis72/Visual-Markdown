import { createRoot } from 'react-dom/client';
import { App } from './App.jsx';

const source = document.getElementById('canvas-data');
const fallback = document.getElementById('read');
const dark = matchMedia('(prefers-color-scheme: dark)');
const inEditor = typeof acquireVsCodeApi === 'function';
const setTheme = () => {
  if (!inEditor) document.body.classList.toggle('vscode-dark', dark.matches);
};
setTheme();
dark.addEventListener('change', setTheme);

try {
  const data = JSON.parse(source.textContent);
  createRoot(document.getElementById('app')).render(<App initial={data} />);
  // The static reading view is only the fallback without JavaScript; the app prints its own reading view.
  fallback.remove();
} catch (error) {
  const banner = document.getElementById('viewer-fallback-error');
  if (banner) {
    banner.textContent = error.message;
    banner.hidden = false;
  }
}
