import { createRoot } from 'react-dom/client';
import './styles.css';
import App from './App';

// Si pegan un enlace compartido en la misma pestaña, recargar para abrirlo.
window.addEventListener('hashchange', () => location.reload());

createRoot(document.getElementById('root')!).render(<App />);
