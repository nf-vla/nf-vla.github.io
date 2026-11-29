/*
 * Chart behaviour. Every chart is rendered complete on the server; this file
 * only re-ranks, re-positions and adds the hover layer. All movement is a CSS
 * transition on transform, so a second choice made mid-animation simply
 * retargets from wherever the marks are.
 */
const minus = value => `${value < 0 ? '−' : '+'}`;

/* A segmented control: native radios, with a thumb that slides to the choice. */
export function initSegmented(control) {
  const thumb = control.querySelector('.segmented-thumb');
  const inputs = Array.from(control.querySelectorAll('input'));
  const place = () => {
    const label = inputs.find(input => input.checked)?.closest('label');
    if (!label) return;
    thumb.style.width = `${label.offsetWidth}px`;
    thumb.style.height = `${label.offsetHeight}px`;
    thumb.style.transform = `translate(${label.offsetLeft}px, ${label.offsetTop}px)`;
  };
  place();
  // Let the first placement land without animating in from the corner.
  requestAnimationFrame(() => control.setAttribute('data-ready', ''));
  control.addEventListener('change', place);
  control.addEventListener('segmented:sync', place);
  new ResizeObserver(place).observe(control);
}

/* One tooltip per chart. Values lead, labels follow; text is set, never parsed. */
function createTooltip(element, host) {
  const hide = () => { element.hidden = true; };
  const show = (heading, rows, anchor, pointerX) => {
    element.replaceChildren();
    const title = document.createElement('strong');
    title.textContent = heading;
    element.append(title);
    rows.forEach(([value, label, current]) => {
      const row = document.createElement('span');
      row.className = 'tooltip-row';
      if (current) row.setAttribute('data-current', '');
      const figure = document.createElement('b');
      figure.textContent = value;
      const name = document.createElement('span');
      name.textContent = label;
      row.append(figure, name);
      element.append(row);
    });
    element.hidden = false;
    const bounds = host.getBoundingClientRect();
    const target = anchor.getBoundingClientRect();
    const x = (pointerX ?? target.left + Math.min(target.width / 2, 160)) - bounds.left + 14;
    const left = Math.max(0, Math.min(x, bounds.width - element.offsetWidth));
    const below = target.bottom - bounds.top + 6;
    const above = target.top - bounds.top - element.offsetHeight - 6;
    // Flip above the mark when there is no room underneath in the viewport.
    const top = target.bottom + element.offsetHeight + 12 > window.innerHeight && above > -bounds.top ? above : below;
    element.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  };
  return { show, hide };
}

/* Ranked bars: one row per method, re-sorted by the chosen column. */
export function initRanked(chart) {
  const dims = chart.dataset.dims.split('|');
  const minima = chart.dataset.minima.split(',').map(Number);
  const rows = Array.from(chart.querySelectorAll('.rank-row')).map(element => ({
    element,
    values: element.dataset.values.split(',').map(Number),
    sled: element.querySelector('.rank-sled'),
    figure: element.querySelector('.rank-value'),
    name: element.querySelector('[data-name]').textContent.trim(),
  }));
  const tooltipElement = chart.querySelector('.chart-tooltip');
  const tooltip = tooltipElement ? createTooltip(tooltipElement, chart) : null;
  let dim = Number(chart.querySelector('input:checked')?.value ?? dims.length - 1);
  let byRank = [];

  const apply = () => {
    const min = minima[dim];
    const at = value => ((value - min) / (100 - min)) * 100;
    // Colour and identity stay with the method; only its position changes.
    byRank = [...rows].sort((a, b) => b.values[dim] - a.values[dim] || rows.indexOf(a) - rows.indexOf(b));
    byRank.forEach((row, position) => {
      row.element.style.setProperty('--rank', String(position));
      row.element.tabIndex = position === 0 ? 0 : -1;
      row.sled.style.transform = `translateX(${(at(row.values[dim]) - 100).toFixed(2)}%)`;
      row.figure.textContent = row.values[dim].toFixed(1);
    });
  };

  chart.addEventListener('change', event => {
    if (!event.target.matches('.segmented input')) return;
    dim = Number(event.target.value);
    tooltip?.hide();
    apply();
  });

  const describe = (row, pointerX) => tooltip?.show(
    row.name,
    row.values.map((value, index) => [`${value.toFixed(1)}%`, dims[index], index === dim]),
    row.element,
    pointerX,
  );
  rows.forEach(row => {
    if (tooltip) {
      row.element.addEventListener('pointermove', event => {
        if (event.pointerType === 'mouse') describe(row, event.clientX);
      });
      row.element.addEventListener('pointerleave', tooltip.hide);
      row.element.addEventListener('focus', () => describe(row));
      row.element.addEventListener('blur', tooltip.hide);
    }
    // One tab stop for the chart; arrow keys walk the rows in ranked order.
    row.element.addEventListener('keydown', event => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      byRank[Math.max(0, Math.min(byRank.length - 1, byRank.indexOf(row) + step))].element.focus();
    });
  });
  apply();
}

/* All ablations stay visible; selection emphasizes one series and its figures. */
export function initAblation(chart) {
  const variantName = chart.querySelector('[data-variant-name]');
  const rows = Array.from(chart.querySelectorAll('.db-row'));
  const apply = () => {
    const input = chart.querySelector('.variant-card input:checked');
    const card = input?.closest('.variant-card');
    const values = card?.dataset.values.split(',').map(Number);
    chart.dataset.selected = input?.value ?? 'all';
    variantName.textContent = card?.dataset.short ?? '';
    chart.querySelectorAll('[data-series-id]').forEach(series => {
      series.dataset.highlighted = String(!input || series.dataset.seriesId === input.value);
    });
    rows.forEach((row, index) => {
      if (!values) {
        row.querySelector('[data-variant-value]').textContent = '';
        row.querySelector('[data-variant-delta]').textContent = '';
        return;
      }
      const places = Number(row.dataset.places);
      const difference = values[index] - Number(row.dataset.full);
      row.querySelector('[data-variant-value]').textContent = values[index].toFixed(places);
      row.querySelector('[data-variant-delta]').textContent = `${minus(difference)}${Math.abs(difference).toFixed(places)}`;
    });
  };
  chart.addEventListener('change', event => {
    if (!event.target.matches('.variant-card input')) return;
    if (event.target.checked) {
      chart.querySelectorAll('.variant-card input').forEach(input => {
        if (input !== event.target) input.checked = false;
      });
    }
    apply();
  });
  apply();
}
