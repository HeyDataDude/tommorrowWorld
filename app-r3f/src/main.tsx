/**
 * Track B entry. Mounts the R3F experience + editorial UI. Shares content/ and
 * world-core with Track A via Vite aliases (@content, @world-core).
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Experience } from './scene/Experience';
import { Interface } from './ui/Interface';

function App() {
  return (
    <div id="app" style={{ position: 'fixed', inset: 0 }}>
      <Experience />
      <Interface />
    </div>
  );
}

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
