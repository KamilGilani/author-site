import { uploadCover } from '../lib/upload.js';

export function toast(message, type = 'info', ms = 3500) {
  let root = document.getElementById('toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'toast-root';
    document.body.appendChild(root);
  }
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => el.remove(), ms);
}

const ICON = `<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9.5" r="1.5"/><path d="M21 16l-5-5-8 8"/></svg>`;

export function initUploader(root, { onChange = () => {} } = {}) {
  let url = '';
  const ratio = root.dataset.ratio || '16/9';
  const maxWidth = root.dataset.maxWidth || '100%';

  root.innerHTML = `
    <div class="dropzone" role="button" tabindex="0" aria-label="Upload image" style="--ratio:${ratio};max-width:${maxWidth}">
      <span class="dz-icon">${ICON}</span>
      <p class="dz-title">Click to upload or drag an image here</p>
      <p class="dz-hint">JPG, PNG or WebP · up to 5 MB</p>
      <img class="dz-img" alt="Image preview" />
      <div class="dz-overlay">
        <button type="button" class="btn btn-ghost btn-sm" data-act="replace">Replace</button>
        <button type="button" class="btn btn-ghost btn-sm" data-act="remove">Remove</button>
      </div>
      <div class="dz-loading">Uploading…</div>
    </div>
    <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden />`;

  const zone = root.querySelector('.dropzone');
  const img = root.querySelector('.dz-img');
  const input = root.querySelector('input[type="file"]');

  const setUrl = (value) => {
    url = value || '';
    if (url) {
      img.src = url;
      zone.classList.add('has-image');
    } else {
      img.removeAttribute('src');
      zone.classList.remove('has-image');
    }
  };

  async function handleFile(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast('Please choose an image file.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast('That image is over 5 MB. Please use a smaller one.', 'error');
      return;
    }
    zone.classList.add('uploading');
    try {
      setUrl(await uploadCover(file));
      onChange(url);
      toast('Image uploaded. Remember to save.', 'success');
    } catch (err) {
      toast('Upload failed: ' + err.message, 'error', 6000);
    } finally {
      zone.classList.remove('uploading');
      input.value = '';
    }
  }

  zone.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'remove') { setUrl(''); onChange(''); return; }
    if (act === 'replace') { input.click(); return; }
    if (!zone.classList.contains('has-image')) input.click();
  });
  zone.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target === zone) {
      e.preventDefault();
      if (!zone.classList.contains('has-image')) input.click();
    }
  });
  ['dragenter', 'dragover'].forEach((ev) =>
    zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add('dragover'); })
  );
  ['dragleave', 'drop'].forEach((ev) =>
    zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove('dragover'); })
  );
  zone.addEventListener('drop', (e) => handleFile(e.dataTransfer.files[0]));
  input.addEventListener('change', () => handleFile(input.files[0]));

  return { getUrl: () => url, setUrl };
}

export function trackUnsaved(form, onState = () => {}) {
  let dirty = false;
  const set = (value) => { dirty = value; onState(value); };
  form.addEventListener('input', () => set(true));
  window.addEventListener('beforeunload', (e) => {
    if (dirty) { e.preventDefault(); e.returnValue = ''; }
  });
  return { markDirty: () => set(true), markClean: () => set(false) };
}

export function onSaveShortcut(fn) {
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      fn();
    }
  });
}