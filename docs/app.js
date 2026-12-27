const APK_PATH = 'dl/DarkCode-Infinite.apk';
const APK_NAME = 'DarkCode-Infinite-3.9.15.apk';
const EXPECTED = 'a8e1ec672c9e9dfa0f096ac8f6a9950655b5d729903506ad7be659ddcca7c347';

/* The bytes behind a fixed filename go stale the moment a new build ships, and GitHub
 * Pages answers this path with Cache-Control: max-age=600. Both the fetch below and the
 * browser fallback would otherwise be free to hand back the previous build under the
 * current page's promise. Keying the query on the published hash gives every build its
 * own URL, so no browser cache and no edge cache can serve the one before it. */
const APK_URL = APK_PATH + '?v=' + EXPECTED.slice(0, 12);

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

/* download: stream the package, show real bytes, verify, then hand it to Android */

const APK_FALLBACK_BYTES = 15756094; /* last published size, used only if content-length is stripped */

const dlPanel = document.getElementById('dl-panel');
const dlPct = document.getElementById('dl-pct');
const dlFill = document.getElementById('dl-fill');
const dlGot = document.getElementById('dl-got');
const dlSpeed = document.getElementById('dl-speed');
const dlEta = document.getElementById('dl-eta');
const dlHash = document.getElementById('dl-hash');
const dlStatus = document.getElementById('dl-status');

const dlButtons = Array.from(document.querySelectorAll('[data-download]'));
let downloading = false;

function setLabel(button, text) {
  if (!button) return;
  if (!button.dataset.label) button.dataset.label = button.innerHTML;
  button.innerHTML = text;
}

function restore(button, delay) {
  if (!button) return;
  setTimeout(() => {
    if (button.dataset.label) button.innerHTML = button.dataset.label;
    button.disabled = false;
  }, delay);
}

function setState(state) {
  if (dlPanel) dlPanel.dataset.state = state;
}

function setStatus(text) {
  if (dlStatus) dlStatus.textContent = text;
}

function setHash(text, ok) {
  if (!dlHash) return;
  dlHash.textContent = text;
  if (typeof ok === 'boolean') dlHash.dataset.ok = ok ? '1' : '0';
  else dlHash.removeAttribute('data-ok');
}

function setBar(pct) {
  if (dlFill) dlFill.style.width = Math.max(0, Math.min(100, pct)).toFixed(1) + '%';
  if (dlPct) dlPct.textContent = String(Math.floor(Math.max(0, Math.min(100, pct))));
}

function digestOf(blob) {
  if (!window.crypto || !window.crypto.subtle) return Promise.resolve('');
  return blob.arrayBuffer()
    .then((buffer) => window.crypto.subtle.digest('SHA-256', buffer))
    .then(hex)
    .catch(() => '');
}

function shortDigest(digest) {
  return digest.slice(0, 10) + '...' + digest.slice(-6);
}

async function stream() {
  if (downloading) return;
  downloading = true;

  const button = dlButtons[0];
  dlButtons.forEach((b) => { b.disabled = true; });
  setLabel(button, 'Downloading');

  setState('active');
  setStatus('Connecting');
  setBar(0);
  if (dlGot) dlGot.textContent = '0 B';
  if (dlSpeed) dlSpeed.textContent = '\u2014';
  if (dlEta) dlEta.textContent = '\u2014';
  setHash('reading', undefined);

  const started = performance.now();
  let total = APK_FALLBACK_BYTES;

  try {
    const response = await fetch(APK_URL, { cache: 'no-store' });
    if (!response.ok || !response.body) throw new Error('HTTP ' + response.status);

    total = Number(response.headers.get('content-length')) || APK_FALLBACK_BYTES;

    const reader = response.body.getReader();
    const chunks = [];
    let got = 0;
    let speed = 0;
    let windowAt = started;
    let windowGot = 0;
    let paintedAt = 0;

    setStatus('Transferring');

    for (;;) {
      const step = await reader.read();
      if (step.done) break;
      chunks.push(step.value);
      got += step.value.length;

      const now = performance.now();
      if (now - paintedAt < 70) continue;
      paintedAt = now;

      const elapsed = (now - windowAt) / 1000;
      if (elapsed >= 0.2) {
        const instant = (got - windowGot) / elapsed;
        speed = speed > 0 ? speed * 0.7 + instant * 0.3 : instant;
        windowAt = now;
        windowGot = got;
      }

      setBar((got / total) * 100);
      if (dlGot) dlGot.textContent = human(got) + ' / ' + human(total);
      if (dlSpeed && speed > 0) dlSpeed.textContent = human(speed) + '/s';
      if (dlEta) {
        const left = speed > 1 ? (total - got) / speed : 0;
        dlEta.textContent = left > 0 ? Math.ceil(left) + 's' : '\u2014';
      }
    }

    const elapsed = Math.max(0.001, (performance.now() - started) / 1000);
    setBar(100);
    if (dlGot) dlGot.textContent = human(got);
    if (dlSpeed) dlSpeed.textContent = human(got / elapsed) + '/s';
    if (dlEta) dlEta.textContent = '0s';

    setStatus('Hashing');
    const blob = new Blob(chunks, { type: 'application/vnd.android.package-archive' });
    const digest = await digestOf(blob);

    let verified = true;
    if (!digest) {
      setHash('not checked', undefined);
      verified = false;
    } else if (digest === EXPECTED) {
      setHash('\u2713 ' + shortDigest(digest), true);
      if (dlHash) dlHash.title = digest;
    } else {
      setHash('\u2715 ' + shortDigest(digest), false);
      if (dlHash) dlHash.title = digest;
      verified = false;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = APK_NAME;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);

    setState(verified ? 'done' : 'error');
    setStatus(verified ? 'Verified \u00b7 handing to Android' : 'Saved \u00b7 checksum differs');

    setLabel(button, 'Downloaded');
    downloading = false;
    dlButtons.forEach((b) => { b.disabled = false; });
    restore(button, 5000);
  } catch (error) {
    setState('error');
    setStatus('Handed to the browser');
    if (dlSpeed) dlSpeed.textContent = '\u2014';
    if (dlEta) dlEta.textContent = '\u2014';
    downloading = false;
    dlButtons.forEach((b) => { b.disabled = false; });
    if (button && button.dataset.label) button.innerHTML = button.dataset.label;
    window.location.href = APK_URL;
  }
}

dlButtons.forEach((button) => {
  button.addEventListener('click', () => stream());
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
    resultVerdict.textContent = 'Match. This is the published 3.9.15 APK.';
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
