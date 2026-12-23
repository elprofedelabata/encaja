import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter/index.css';
import '@fontsource-variable/bricolage-grotesque/index.css';
import './styles.css';
import { App } from './App';
import { watchUpdates } from './updates';

watchUpdates();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
