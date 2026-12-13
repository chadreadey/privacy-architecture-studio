import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import '../../styles/fonts.css';
import '../../styles/tokens.css';
import '../../styles/global.css';
import { ResultPreview } from './ResultPreview';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <ResultPreview />
    </MotionConfig>
  </StrictMode>,
);
