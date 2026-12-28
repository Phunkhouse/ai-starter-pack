(() => {
  const NAMES = ['Sprint', 'MVP', 'Production'];
  const PROFILES = [
    { for: 'Hours to days: assignments, hackathons, prototypes.', tone: 'sun', icon: 'b-s',
      adds: 'A time box, a short SPEC with a decision log, test-first core logic, one local verify command and the README as a deliverable. No PR review or CI gate: the verify command and the evidence in STATUS.md replace them.' },
    { for: 'Weeks to months of discovery and iteration.', tone: 'coral', icon: 'b-m',
      adds: 'An assumptions register with how each gets confirmed, one backlog, decision records for hard-to-reverse choices, risk-based tests, independent CI before merge and a written deploy. Moves to Production with an upgrade guide.' },
    { for: 'Long-lived applications people depend on.', tone: 'leaf', icon: 'b-p',
      adds: 'A full SPEC, design and decision records, milestones with acceptance checks, a visible version for every release, independent CI on every PR before merge, and one PR at a time that the owner merges.' }
  ];
  const RISKS = [
    ['Stores personal data', 'Only the data it needs, server-side access checks, no personal data in logs, seeds or tests.'],
    ['Handles money', 'Amounts computed on the server, idempotent operations, tests for rounding and failures.'],
    ['Has sign-in', 'Authorization checked on the server for every route, and tests that one user cannot reach another’s data.'],
    ['Has real users', 'Backups with a tested restore, error monitoring and a rollback path.'],
    ['Is used day to day', 'A visible version that changes with each release and leads to its commit, even with a single user.'],
    ['Is publicly reachable', 'Dependency and secret scanning, rate limits on endpoints open to abuse, security headers.']
  ];
  const RISK_ON = [2, 3];
  const N = '\u2014';
  // Recipes come from recipes.js, which scripts/site-recipes.py generates from the README's recipe table.
  const RECIPES = window.RECIPES || [];
  // Recipes the picker's questions bring forward.
  const TRIGGERS = { 'next-fullstack': 'next', 'seed-data': 'db', 'subfloor-ui': 'ui', 'discovery': 'open' };
  const REPO = 'https://github.com/Phunkhouse/ai-starter-pack/blob/main/recipes/';
  const $ = id => document.getElementById(id);
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  // risk checkboxes
  $('risk-boxes').innerHTML = RISKS.map((r, i) =>
    `<label><input type="checkbox" id="r-${i}" ${RISK_ON.includes(i) ? 'checked' : ''}>${r[0]}</label>`).join('');

  const kind = s => s.startsWith('stack') ? 'stack' : s === 'default' ? 'default' : s.startsWith('offered') ? 'offered'
    : s === 'opt-in' ? 'opt-in' : s.startsWith('when needed') ? 'when' : 'none';

  function pick() {
    const p = +document.querySelector('input[name="h"]:checked').value;
    const on = { next: $('t-next').checked, db: $('t-db').checked, ui: $('t-ui').checked, open: $('t-open').checked };
    const prof = PROFILES[p];
    const root = document.querySelector('.answer');
    root.style.setProperty('--tone', `var(--${prof.tone})`);
    root.style.setProperty('--tone-soft', `var(--${prof.tone}-soft)`);
    $('badge-use').setAttribute('href', '#' + prof.icon);
    $('p-name').textContent = NAMES[p];
    $('p-for').textContent = prof.for;
    $('p-adds').textContent = prof.adds;

    const setup = [], now = [], optin = [], later = [];
    for (const { dir, profiles } of RECIPES) {
      const s = profiles[p], k = kind(s), trig = TRIGGERS[dir];
      if (k === 'none') continue;
      if (k === 'stack') { if (!trig || on[trig]) setup.push(dir); continue; }
      if (trig && on[trig]) { now.push(dir); continue; }
      if (k === 'default') setup.push(dir);
      // "offered at setup" is offered to every project; other offers wait for their condition.
      else if (k === 'offered' && s === 'offered at setup') now.push(dir);
      else if (k === 'opt-in') optin.push(dir);
      else later.push(dir);
    }
    const g = (title, list, hot) => `<div class="group${hot ? ' hot' : ''}"><span class="eyebrow">${title}</span><ul>${
      list.length ? list.map(d => `<li>${d}</li>`).join('') : '<li class="empty">None</li>'}</ul></div>`;
    $('groups').innerHTML = g('Part of setup', setup) + g('Offered for this project', now, true) + g('Opt-in', optin) + g('Later, when needed', later);

    const risks = RISKS.filter((_, i) => $('r-' + i).checked);
    $('risks').innerHTML = risks.length
      ? risks.map(r => `<div><b>${r[0]}</b><span>${r[1]}</span></div>`).join('')
      : '<div class="none">No risk triggers. Record that, and revisit when one appears.</div>';

    const recipes = setup.concat(now);
    const lines = [
      `- Profile: \`${NAMES[p]}\`, from starter pack \`<revision>\`, with recipes \`${recipes.length ? recipes.join(', ') : 'none'}\`.`,
      `- Risk triggers that apply: \`${risks.length ? risks.map(r => r[0]).join(', ') : 'none'}\`. Overrides: \`none\`.`,
      `- Only the owner changes the profile or an override.`
    ];
    $('gov').dataset.text = '## Governance\n\n' + lines.join('\n');
    $('gov').innerHTML = '<span class="k">## Governance</span>\n\n' + esc(lines.join('\n'));
  }
  $('ask').addEventListener('change', pick);
  $('ask').addEventListener('submit', e => e.preventDefault());
  pick();

  // recipe table
  // `use` is HTML that site-recipes.py rendered and escaped from the README.
  $('rows').innerHTML = RECIPES.length ? RECIPES.map(({ dir, title, use, profiles }) => `<tr data-st="${esc(profiles.join('|'))}">
    <td class="name"><a href="${REPO}${dir}/README.md">${esc(title)}</a><code>${dir}</code></td>
    <td class="use">${use}</td>
    ${profiles.map((s, i) => `<td data-c="${i}"><span class="st st-${kind(s)}">${esc(s)}</span></td>`).join('')}</tr>`).join('')
    : '<tr><td colspan="5">The recipe list did not load. See the <a href="https://github.com/Phunkhouse/ai-starter-pack#recipes">README</a>.</td></tr>';
  document.querySelectorAll('.filters .chip').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.filters .chip').forEach(c => c.setAttribute('aria-pressed', String(c === b)));
    const f = b.dataset.f;
    document.querySelectorAll('#rows tr').forEach(tr => { tr.hidden = f !== 'all' && (tr.dataset.st || '').split('|')[+f] === N; });
    document.querySelectorAll('[data-c]').forEach(c => c.classList.toggle('dim', f !== 'all' && c.dataset.c !== f));
  }));

  // copy buttons
  async function copy(btn, el, text) {
    try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; }
    catch { const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); btn.textContent = 'Selected'; }
    setTimeout(() => { btn.textContent = 'Copy'; }, 1600);
  }
  document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => copy(b, b.previousElementSibling, b.previousElementSibling.textContent)));
  $('copy-gov').addEventListener('click', e => copy(e.currentTarget, $('gov'), $('gov').dataset.text));
})();
