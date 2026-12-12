const EXPECTED = 'a0ac346f0bb0ed42eff2aa189d05918d7f5240baef94ce0b9091564fb8734d84';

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
