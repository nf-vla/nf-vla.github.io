/* Progressive enhancement: all research content and downloads work without JS. */
import { initFlow } from './flow.js';
import { initAblation, initRanked, initSegmented } from './charts.js';
import { initRollouts } from './rollouts.js';

(() => {
  'use strict';
  document.documentElement.classList.add('js');

  // Copy feedback is truthful even if clipboard permissions are unavailable.
  const copyButton = document.querySelector('.copy-button');
  if (copyButton) {
    const copyLabel = copyButton.querySelector('span');
    const citation = document.querySelector('#bibtex-code');
    const copyStatus = document.querySelector('.copy-status');
    let copyTimer;
    copyButton.addEventListener('click', async () => {
      clearTimeout(copyTimer);
      let copied = false;
      try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
        await navigator.clipboard.writeText(citation.textContent);
        copied = true;
      } catch {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(citation);
        selection.removeAllRanges();
        selection.addRange(range);
        try { copied = document.execCommand('copy'); } catch { copied = false; }
        if (copied) selection.removeAllRanges();
      }
      copyLabel.textContent = copied ? 'Copied' : 'Copy BibTeX';
      copyStatus.textContent = copied ? 'Citation copied to clipboard.' : 'Select the citation and copy it, or download the .bib file.';
      copyTimer = setTimeout(() => {
        copyLabel.textContent = 'Copy BibTeX';
        if (copied) copyStatus.textContent = '';
      }, 2500);
    });
  }
  // Reveal the controls first: the thumbs and the flow measure themselves once visible.
  document.querySelectorAll('[data-enhance]').forEach(element => { element.hidden = false; });
  document.querySelectorAll('[data-segmented]').forEach(initSegmented);
  document.querySelectorAll('[data-ranked]').forEach(initRanked);
  document.querySelectorAll('[data-ablation]').forEach(initAblation);
  document.querySelectorAll('[data-flow]').forEach(initFlow);
  initRollouts(Array.from(document.querySelectorAll('[data-rollout]')));
})();
