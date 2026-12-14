import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const rootEl = document.getElementById('root');
if (rootEl) {
  try {
    createRoot(rootEl).render(<App />);
  } catch (err) {
    rootEl.textContent = err instanceof Error ? err.message : 'Unable to start A Fiancee.';
  }
}
