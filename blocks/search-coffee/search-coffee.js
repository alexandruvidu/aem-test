/**
 * Search Coffee block
 *
 * Receives the LLMApps bridge from aem-embed.js as a second argument.
 * Reads bridge.toolResult.structuredContent and renders product cards.
 *
 * structuredContent shape:
 *   { query, roastType, category, results: [{ id, name, price, category, roastType, imageUrl, description }], total }
 *
 * @param {HTMLElement} block  - the block DOM element
 * @param {object}      bridge - LLMApps bridge from aem-embed.js
 */
export default async function decorate(block, bridge) {
  block.textContent = 'Searching…';

  let data;
  try {
    const result = await bridge.toolResult;
    data = result?.structuredContent || result;
  } catch {
    block.textContent = 'Error loading search results.';
    return;
  }

  if (!data || typeof data.query === 'undefined') {
    block.textContent = 'Search results not available.';
    return;
  }

  const { query, roastType, category, results = [], total = 0 } = data;

  // Apply host theme
  const applyTheme = (theme) => {
    block.dataset.theme = theme === 'dark' ? 'dark' : 'light';
  };
  applyTheme(bridge.hostContext?.theme);
  bridge.onContextChange?.((ctx) => { if (ctx.theme) applyTheme(ctx.theme); });

  // Clear loading state
  block.innerHTML = '';

  // ── Header ──────────────────────────────────────────────────────
  const header = document.createElement('div');
  header.className = 'sc-header';

  const title = document.createElement('h2');
  title.className = 'sc-title';
  title.textContent = `Results for "${query}"`;
  header.appendChild(title);

  if (roastType || category) {
    const meta = document.createElement('div');
    meta.className = 'sc-meta';
    [roastType, category].filter(Boolean).forEach((label) => {
      const badge = document.createElement('span');
      badge.className = 'sc-filter-badge';
      badge.textContent = label;
      meta.appendChild(badge);
    });
    header.appendChild(meta);
  }

  block.appendChild(header);

  // ── Empty state ──────────────────────────────────────────────────
  if (total === 0) {
    const empty = document.createElement('div');
    empty.className = 'sc-empty';
    empty.innerHTML = `
      <div class="sc-empty-icon">☕</div>
      <p class="sc-empty-title">No results for "${query}"</p>
      <p class="sc-empty-hint">Try a different keyword, or remove roast or category filters.</p>
    `;
    block.appendChild(empty);
    return;
  }

  // ── Result count ────────────────────────────────────────────────
  const count = document.createElement('p');
  count.className = 'sc-count';
  count.textContent = `${total} product${total !== 1 ? 's' : ''} found`;
  block.appendChild(count);

  // ── Card grid ───────────────────────────────────────────────────
  const grid = document.createElement('div');
  grid.className = 'sc-grid';

  results.forEach((coffee) => {
    const card = document.createElement('div');
    card.className = 'sc-card';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `View details for ${coffee.name}`);

    if (coffee.imageUrl) {
      const imgWrap = document.createElement('div');
      imgWrap.className = 'sc-card-image';
      const img = document.createElement('img');
      img.src = coffee.imageUrl;
      img.alt = coffee.name;
      img.loading = 'lazy';
      imgWrap.appendChild(img);
      card.appendChild(imgWrap);
    }

    const body = document.createElement('div');
    body.className = 'sc-card-body';
    body.innerHTML = `
      <div class="sc-badges">
        <span class="sc-badge sc-badge-category">${coffee.category}</span>
        <span class="sc-badge sc-badge-roast">${coffee.roastType}</span>
      </div>
      <h3 class="sc-card-name">${coffee.name}</h3>
      <div class="sc-card-id">${coffee.id.toUpperCase()}</div>
      <div class="sc-card-price">${coffee.price}</div>
      <p class="sc-card-desc">${coffee.description}</p>
      <div class="sc-card-action">View details →</div>
    `;
    card.appendChild(body);

    const handleSelect = () => {
      bridge.sendMessage(`Tell me more about ${coffee.name} (${coffee.id})`);
    };
    card.addEventListener('click', handleSelect);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelect(); }
    });

    grid.appendChild(card);
  });

  block.appendChild(grid);
}
