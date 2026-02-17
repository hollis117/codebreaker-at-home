import { getUser } from '../state/user';

interface GameEntry {
  name: string;
  description: string;
  hash: string;
}

const games: GameEntry[] = [
  {
    name: 'Codebreaker',
    description: 'Crack the secret code. Choose your difficulty. Green means right digit, right spot. Yellow means right digit, wrong spot.',
    hash: '#codebreaker',
  },
];

function escapeHtml(str: string): string {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

export function renderHome(container: HTMLElement) {
  const user = getUser();
  const wrapper = document.createElement('div');
  wrapper.className = 'home';

  wrapper.innerHTML = `
    <div class="home-user">Logged in as: <strong>${escapeHtml(user.displayName)}</strong></div>
    <h1 class="home-title">&gt; Games_at_Home</h1>
    <p class="home-subtitle">// select a program to run</p>
    <div class="game-grid"></div>
    <a href="#scores" class="home-scores-link">// view scoreboard &rarr;</a>
  `;

  const grid = wrapper.querySelector('.game-grid')!;

  for (const game of games) {
    const card = document.createElement('a');
    card.href = game.hash;
    card.className = 'game-card';
    card.innerHTML = `
      <h2>${game.name}</h2>
      <p>${game.description}</p>
    `;
    grid.appendChild(card);
  }

  container.appendChild(wrapper);
}
