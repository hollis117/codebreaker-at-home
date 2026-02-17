import { renderHome } from './pages/home';
import { renderCodebreaker } from './pages/codebreaker';
import { renderScores } from './pages/scores';
import { fetchUser } from './api/client';
import { setUser } from './state/user';
import './style.css';

type Route = 'home' | 'codebreaker' | 'scores';

function getRoute(): Route {
  const hash = window.location.hash.slice(1);
  if (hash === 'codebreaker') return 'codebreaker';
  if (hash === 'scores') return 'scores';
  return 'home';
}

function render() {
  const app = document.getElementById('app')!;
  app.innerHTML = '';

  const route = getRoute();
  switch (route) {
    case 'codebreaker':
      renderCodebreaker(app);
      break;
    case 'scores':
      renderScores(app);
      break;
    default:
      renderHome(app);
  }
}

async function init() {
  const user = await fetchUser();
  setUser(user);
  window.addEventListener('hashchange', render);
  render();
}

init();
