import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { IssueReturnPreview } from './IssueReturnPreview';
import './preview.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <IssueReturnPreview />
  </StrictMode>,
);
