import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import KimGameApp from './components/KimGameApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <KimGameApp />
  </StrictMode>,
);
