import { Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <Suspense
    fallback={
      <div className="grid min-h-dvh place-items-center" role="status">
        Uzland ···
      </div>
    }
  >
    <App />
  </Suspense>,
);
