const APK_URL = 'dl/DarkCode-Infinite.apk';
const APK_NAME = 'DarkCode-Infinite-3.8.40.apk';
const EXPECTED = 'd4802352b1bf490eb0a912e350ef560bba83ebbc5be5a7d3321e316e4d02d62c';

/* background: drifting code, dim enough to read over */

(function rain() {
  const canvas = document.getElementById('rain');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const slow = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const glyphs = '01{}[]()<>;:/*+-=$#%&abcdefghijklmnopqrstuvwxyz0123456789';
  const size = 14;
  let cols = [];
  let width = 0;
  let height = 0;
  let last = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#07090c';
    ctx.fillRect(0, 0, width, height);
    const count = Math.ceil(width / size);
    cols = new Array(count).fill(0).map(() => ({
      y: Math.random() * height / size,
      speed: 0.35 + Math.random() * 0.75,
      glow: 0.2 + Math.random() * 0.55
    }));
  }

  function paintColumn(x, y, alpha) {
    const glyph = glyphs.charAt((Math.random() * glyphs.length) | 0);
    ctx.fillStyle = 'rgba(74, 222, 155, ' + alpha.toFixed(3) + ')';
    ctx.fillText(glyph, x * size, y * size);
  }

  function frame(now) {
    if (slow) return;
    requestAnimationFrame(frame);
    if (document.hidden) return;
    if (now - last < 1000 / 26) return;
    last = now;

    ctx.fillStyle = 'rgba(7, 9, 12, 0.12)';
    ctx.fillRect(0, 0, width, height);
    ctx.font = size + 'px ui-monospace, Menlo, Consolas, monospace';

    for (let i = 0; i < cols.length; i++) {
      const col = cols[i];
      paintColumn(i, col.y, col.glow);
      col.y += col.speed;
      if (col.y * size > height && Math.random() > 0.975) {
        col.y = -Math.random() * 8;
        col.speed = 0.35 + Math.random() * 0.75;
        col.glow = 0.2 + Math.random() * 0.55;
      }
    }
  }

  function staticFrame() {
    ctx.fillStyle = '#07090c';
    ctx.fillRect(0, 0, width, height);
    ctx.font = size + 'px ui-monospace, Menlo, Consolas, monospace';
    for (let i = 0; i < cols.length; i++) {
      paintColumn(i, cols[i].y, 0.14);
    }
  }

  resize();
  window.addEventListener('resize', () => {
    resize();
    if (slow) staticFrame();
  });

  if (slow) {
    staticFrame();
  } else {
    requestAnimationFrame(frame);
  }
})();

/* copy buttons */

document.querySelectorAll('[data-copy]').forEach((button) => {
  button.addEventListener('click', async () => {
    const value = button.dataset.copy;
    const done = () => {
      const was = button.textContent;
      button.textContent = 'Copied';
      setTimeout(() => { button.textContent = was; }, 1400);
    };
    try {
      await navigator.clipboard.writeText(value);
      done();
    } catch (error) {
      const field = document.createElement('textarea');
      field.value = value;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      try { document.execCommand('copy'); done(); } catch (ignored) {}
      document.body.removeChild(field);
    }
  });
});

/* download: stream the package, show real bytes, save at 100 */

const dlButtons = Array.from(document.querySelectorAll('[data-download]'));
let downloading = false;

function mb(bytes) {
  return (bytes / 1048576).toFixed(1) + ' MB';
}

function setLabel(button, text) {
  if (!button.dataset.label) button.dataset.label = button.innerHTML;
  button.innerHTML = text;
}

function restore(button, delay) {
  setTimeout(() => {
    if (button.dataset.label) button.innerHTML = button.dataset.label;
    button.disabled = false;
  }, delay);
}

async function stream(button) {
  if (downloading) return;
  downloading = true;

  const box = button.closest('.dl-box');
  const panel = box ? box.querySelector('.dl') : null;
  const fill = panel ? panel.querySelector('.dl-bar i') : null;
  const note = panel ? panel.querySelector('.dl-note') : null;

  dlButtons.forEach((b) => { b.disabled = true; });
  setLabel(button, 'Downloading');

  if (panel) {
    panel.hidden = false;
    if (box) box.classList.remove('ready');
  }

  const show = (pct, text) => {
    if (fill) fill.style.width = pct.toFixed(1) + '%';
    if (note) note.textContent = text;
  };

  show(0, 'Starting');

  try {
    const response = await fetch(APK_URL, { cache: 'no-store' });
    if (!response.ok || !response.body) throw new Error('no stream');

    const total = Number(response.headers.get('content-length')) || 8148581;
    const reader = response.body.getReader();
    const chunks = [];
    let got = 0;

    for (;;) {
      const step = await reader.read();
      if (step.done) break;
      chunks.push(step.value);
      got += step.value.length;
      const pct = Math.min(100, (got / total) * 100);
      show(pct, pct.toFixed(0) + '% - ' + mb(got) + ' of ' + mb(total));
    }

    show(100, '100% - saved');
    if (box) box.classList.add('ready');

    const blob = new Blob(chunks, { type: 'application/vnd.android.package-archive' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = APK_NAME;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);

    setLabel(button, 'Downloaded');
    downloading = false;
    dlButtons.forEach((b) => { b.disabled = false; });
    restore(button, 5000);
  } catch (error) {
    show(0, 'Handing it to the browser');
    downloading = false;
    dlButtons.forEach((b) => { b.disabled = false; });
    if (button.dataset.label) button.innerHTML = button.dataset.label;
    window.location.href = APK_URL;
  }
}

dlButtons.forEach((button) => {
  button.addEventListener('click', () => stream(button));
});

/* hash verifier */

const drop = document.getElementById('drop');
const input = document.getElementById('file');
const result = document.getElementById('result');
const resultKey = document.getElementById('result-k');
const resultHash = document.getElementById('result-h');
const resultVerdict = document.getElementById('result-v');

function hex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function human(size) {
  if (size >= 1048576) return (size / 1048576).toFixed(1) + ' MB';
  if (size >= 1024) return (size / 1024).toFixed(0) + ' KB';
  return size + ' B';
}

async function check(file) {
  result.hidden = false;
  result.className = 'result';
  resultKey.textContent = file.name + ' - ' + human(file.size);
  resultHash.textContent = '';
  resultVerdict.textContent = 'Hashing...';

  if (!window.crypto || !window.crypto.subtle) {
    resultVerdict.textContent = 'This browser cannot hash files. Open the page over HTTPS.';
    return;
  }

  let digest;
  try {
    digest = hex(await window.crypto.subtle.digest('SHA-256', await file.arrayBuffer()));
  } catch (error) {
    resultVerdict.textContent = 'Could not read the file: ' + (error && error.message ? error.message : 'unknown error');
    return;
  }

  resultHash.textContent = digest;
  if (digest === EXPECTED) {
    result.className = 'result ok';
    resultVerdict.textContent = 'Match. This is the published 3.8.40 APK.';
  } else {
    result.className = 'result bad';
    resultVerdict.textContent = 'Mismatch. This file is not the published build.';
  }
}

if (drop && input) {
  const pick = () => input.click();

  drop.addEventListener('click', pick);
  drop.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      pick();
    }
  });

  input.addEventListener('change', () => {
    if (input.files && input.files[0]) check(input.files[0]);
  });

  ['dragenter', 'dragover'].forEach((name) => {
    drop.addEventListener(name, (event) => {
      event.preventDefault();
      drop.classList.add('over');
    });
  });

  ['dragleave', 'drop'].forEach((name) => {
    drop.addEventListener(name, (event) => {
      event.preventDefault();
      drop.classList.remove('over');
    });
  });

  drop.addEventListener('drop', (event) => {
    const file = event.dataTransfer && event.dataTransfer.files ? event.dataTransfer.files[0] : null;
    if (file) check(file);
  });
}
