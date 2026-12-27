/* Arcade Side B directory sort: dates are original ASB publication, never release/revision. */
(() => {
  'use strict';
  const sort = document.getElementById('asb-directory-sort');
  const grid = document.querySelector('.game-grid, .company-grid');
  if (!sort || !grid) return;
  const cards = Array.from(grid.querySelectorAll(':scope > a.game-card, :scope > a.company-card'));
  const collator = new Intl.Collator('en-US', { sensitivity: 'base', numeric: true });
  const dateFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const records = cards.map(card => {
    const name = card.querySelector('h3')?.textContent.trim() || card.textContent.trim();
    const date = card.dataset.published || '';
    const timestamp = Date.parse(card.dataset.publishedAt || date);
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date));
    if (validDate && !card.querySelector('.asb-added-date')) {
      const line = document.createElement('div');
      line.className = 'asb-added-date';
      const time = document.createElement('time');
      time.dateTime = date;
      time.textContent = dateFormatter.format(new Date(date + 'T00:00:00Z'));
      line.append('Added to ASB: ', time);
      card.querySelector('h3')?.after(line);
    }
    return { card, name, timestamp: validDate && Number.isFinite(timestamp) ? timestamp : null };
  });
  const alpha = (a,b) => collator.compare(a.name,b.name) || collator.compare(a.card.getAttribute('href'),b.card.getAttribute('href'));
  function reorder() {
    const order = sort.value;
    const sorted = [...records].sort((a,b) => {
      if (order === 'az') return alpha(a,b);
      if (order === 'za') return alpha(b,a);
      if (a.timestamp === null || b.timestamp === null) {
        if (a.timestamp === b.timestamp) return alpha(a,b);
        return a.timestamp === null ? 1 : -1;
      }
      return (order === 'newest' ? b.timestamp-a.timestamp : a.timestamp-b.timestamp) || alpha(a,b);
    });
    const frag = document.createDocumentFragment();
    for (const item of sorted) frag.append(item.card);
    grid.append(frag);
  }
  sort.addEventListener('change', reorder);
  sort.disabled = false;
  reorder();
})();
