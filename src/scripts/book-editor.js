import { supabase, requireAuth } from '../lib/supabase-browser.js';
import { toast, initUploader, trackUnsaved, onSaveShortcut } from './ui.js';

const $ = (id) => document.getElementById(id);
let bookId = new URLSearchParams(window.location.search).get('id');

const form = $('book-form');
const tracker = trackUnsaved(form, (dirty) => {
  $('save-state').textContent = dirty ? 'Unsaved changes' : '';
});
const uploader = initUploader($('uploader'), { onChange: () => tracker.markDirty() });

function addLinkRow(label = '', url = '') {
  const row = document.createElement('div');
  row.className = 'link-row';

  const labelInput = document.createElement('input');
  labelInput.className = 'field link-label';
  labelInput.placeholder = 'Label (e.g. Amazon)';
  labelInput.setAttribute('aria-label', 'Link label');
  labelInput.value = label;

  const urlInput = document.createElement('input');
  urlInput.className = 'field link-url';
  urlInput.type = 'url';
  urlInput.placeholder = 'https://…';
  urlInput.setAttribute('aria-label', 'Link address');
  urlInput.value = url;

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'btn btn-ghost btn-sm';
  remove.textContent = 'Remove';
  remove.addEventListener('click', () => {
    row.remove();
    tracker.markDirty();
  });

  row.append(labelInput, urlInput, remove);
  $('links').appendChild(row);
}

function collectLinks() {
  return [...document.querySelectorAll('.link-row')]
    .map((row) => ({
      label: row.querySelector('.link-label').value.trim(),
      url: row.querySelector('.link-url').value.trim(),
    }))
    .filter((l) => l.label || l.url);
}

async function loadBook() {
  const { data, error } = await supabase.from('books').select('*').eq('id', bookId).maybeSingle();
  if (error || !data) {
    toast('Book not found.', 'error');
    return;
  }
  $('heading').textContent = 'Edit book';
  $('title').value = data.title;
  $('blurb').value = data.blurb || '';
  $('year').value = data.published_year ?? '';
  $('order').value = data.sort_order ?? 0;
  uploader.setUrl(data.cover_image || '');
  (data.buy_links || []).forEach((l) => addLinkRow(l.label, l.url));
}

$('add-link').addEventListener('click', () => {
  addLinkRow();
  tracker.markDirty();
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = $('title').value.trim();
  if (!title) return toast('Please add a title.', 'error');

  const links = collectLinks();
  if (links.some((l) => !l.label || !l.url)) {
    return toast('Each link needs both a label and an address.', 'error');
  }
  if (links.some((l) => !/^https?:\/\//i.test(l.url))) {
    return toast('Links must start with http:// or https://', 'error');
  }

  const payload = {
    title,
    blurb: $('blurb').value.trim() || null,
    published_year: $('year').value ? Number($('year').value) : null,
    sort_order: Number($('order').value) || 0,
    cover_image: uploader.getUrl() || null,
    buy_links: links,
  };

  $('save').disabled = true;
  $('save').textContent = 'Saving…';
  const query = bookId
    ? supabase.from('books').update(payload).eq('id', bookId)
    : supabase.from('books').insert(payload);
  const { data, error } = await query.select('id').single();
  $('save').disabled = false;
  $('save').textContent = 'Save book';

  if (error) {
    toast('Could not save: ' + error.message, 'error', 6000);
    return;
  }
  bookId = data.id;
  $('heading').textContent = 'Edit book';
  history.replaceState(null, '', `/admin/book?id=${bookId}`);
  tracker.markClean();
  $('save-state').textContent = 'All changes saved ✓';
  toast('Book saved', 'success');
});

onSaveShortcut(() => form.requestSubmit());

(async () => {
  const session = await requireAuth();
  if (!session) return;
  $('app').classList.remove('hidden');
  if (bookId) await loadBook();
  if (!document.querySelector('.link-row')) addLinkRow();
})();