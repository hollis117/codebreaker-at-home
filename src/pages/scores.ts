import { fetchScores } from '../api/client';
import type { ScoreEntry } from '../types/shared';

function escapeHtml(str: string): string {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function renderScoreRows(scores: ScoreEntry[]): string {
  const recent = [...scores].reverse().slice(0, 50);
  return recent
    .map((s) => {
      const resultClass = s.won ? 'score-won' : 'score-lost';
      const resultText = s.won ? 'CRACKED' : 'DENIED';
      const dateStr = new Date(s.date).toLocaleDateString();
      return `<tr>
        <td>${escapeHtml(s.username)}</td>
        <td>${s.difficulty} (${s.codeLength}d)</td>
        <td class="${resultClass}">${resultText}</td>
        <td>${s.attempts}/${s.maxGuesses}</td>
        <td>${formatDuration(s.durationSeconds)}</td>
        <td>${dateStr}</td>
      </tr>`;
    })
    .join('');
}

export async function renderScores(container: HTMLElement) {
  const wrapper = document.createElement('div');
  wrapper.className = 'home';

  wrapper.innerHTML = `
    <div class="cb-header">
      <a href="#" class="cb-back">&larr; Back to Games</a>
      <h1>// Scoreboard</h1>
    </div>
    <div class="scores-loading">Loading scores...</div>
  `;
  container.appendChild(wrapper);

  const scores = await fetchScores();
  wrapper.querySelector('.scores-loading')!.remove();

  if (scores.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'scores-empty';
    empty.textContent = 'No scores yet. Play a game to get on the board!';
    wrapper.appendChild(empty);
    return;
  }

  const wins = scores.filter((s) => s.won).length;
  const total = scores.length;
  const avgAttempts = total > 0 ? (scores.reduce((sum, s) => sum + s.attempts, 0) / total).toFixed(1) : '0';

  const statsDiv = document.createElement('div');
  statsDiv.className = 'scores-stats';
  statsDiv.innerHTML = `
    <div class="stat-card"><span class="stat-value">${total}</span><span class="stat-label">Games Played</span></div>
    <div class="stat-card"><span class="stat-value">${wins}</span><span class="stat-label">Wins</span></div>
    <div class="stat-card"><span class="stat-value">${total > 0 ? Math.round((wins / total) * 100) : 0}%</span><span class="stat-label">Win Rate</span></div>
    <div class="stat-card"><span class="stat-value">${avgAttempts}</span><span class="stat-label">Avg Attempts</span></div>
  `;
  wrapper.appendChild(statsDiv);

  const tableWrapper = document.createElement('div');
  tableWrapper.className = 'scores-table-wrap';
  tableWrapper.innerHTML = `
    <table class="scores-table">
      <thead>
        <tr>
          <th>Player</th>
          <th>Difficulty</th>
          <th>Result</th>
          <th>Attempts</th>
          <th>Time</th>
          <th>Date</th>
        </tr>
      </thead>
      <tbody>${renderScoreRows(scores)}</tbody>
    </table>
  `;
  wrapper.appendChild(tableWrapper);
}
