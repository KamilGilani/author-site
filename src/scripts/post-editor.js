import { marked } from 'marked';
import { supabase, requireAuth } from '../lib/supabase-browser.js';
import { toast, initUploader, trackUnsaved, onSaveShortcut } from './ui.js';

const $ = (id) => document.getElementById(id);
let postId = new URLSearchParams(window.location.search).get('id');
let slugTouched = false;
let wasPublished = false;

const form = $('post-form');
const tracker = trackUnsaved(form, (dirty) => {
  $('save-state').textContent = dirty ? 'Unsaved changes' : '';
});
const uploader = initUploader($('uploader'), { onChange: () => tracker.markDirty() });

const slugify = (s) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

function renderPreview() {
  $('preview').innerHTML = marked.parse($('content').value || '');
}

function updateSlugHint() {
  $('slug-hint').textContent = $('slug').value || '…';
}

function updateStateLabel() {
  $('state-label').textContent = $('published').checked ? 'Published' : 'Draft';
}

function updateLiveLink() {
  const link = $('live-link');
  const show = postId && wasPublished && $('slug').value;
  link.classList.toggle('hidden', !show);
  if (show) link.href = `/blog/${$('slug').value}`;
}

async function loadPost() {
  const { data, error } = await supabase.from('posts').select('*').eq('id', postId).maybeSingle();
  if (error || !data) {
    toast('Post not found.', 'error');
    return;
  }
  $('heading').textContent = 'Edit post';
  $('title').value = data.title;
  $('slug').value = data.slug;
  $('excerpt').value = data.excerpt || '';
  $('content').value = data.content;
  $('published').checked = data.published;
  uploader.setUrl(data.cover_image || '');
  slugTouched = true;
  wasPublished = data.published;
}

document.querySelectorAll('.tab').forEach((btn) =>
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b === btn));
    $('split').dataset.tab = btn.dataset.tab;
  })
);

$('title').addEventListener('input', () => {
  if (!slugTouched) {
    $('slug').value = slugify($('title').value);
    updateSlugHint();
  }
});
$('slug').addEventListener('input', () => { slugTouched = true; updateSlugHint(); });
$('slug').addEventListener('blur', () => { $('slug').value = slugify($('slug').value); updateSlugHint(); });
$('content').addEventListener('input', renderPreview);
$('published').addEventListener('change', updateStateLabel);

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = $('title').value.trim();
  const slug = slugify($('slug').value || title);
  const content = $('content').value;
  if (!title) return toast('Please add a title.', 'error');
  if (!slug) return toast('Please add a URL slug.', 'error');
  if (!content.trim()) return toast('Please write some content.', 'error');

  const published = $('published').checked;
  const payload = {
    title,
    slug,
    excerpt: $('excerpt').value.trim() || null,
    content,
    cover_image: uploader.getUrl() || null,
    published,
  };
  if (published && !wasPublished) payload.published_at = new Date().toISOString();

  $('save').disabled = true;
  $('save').textContent = 'Saving…';
  const query = postId
    ? supabase.from('posts').update(payload).eq('id', postId)
    : supabase.from('posts').insert(payload);
  const { data, error } = await query.select('id').single();
  $('save').disabled = false;
  $('save').textContent = 'Save post';

  if (error) {
    toast(
      error.code === '23505' ? 'That slug is already used. Try another one.' : 'Could not save: ' + error.message,
      'error',
      6000
    );
    return;
  }
  postId = data.id;
  wasPublished = published;
  $('slug').value = slug;
  updateSlugHint();
  $('heading').textContent = 'Edit post';
  history.replaceState(null, '', `/admin/post?id=${postId}`);
  updateLiveLink();
  tracker.markClean();
  $('save-state').textContent = 'All changes saved ✓';
  toast('Post saved', 'success');
});

onSaveShortcut(() => form.requestSubmit());

(async () => {
  const session = await requireAuth();
  if (!session) return;
  $('app').classList.remove('hidden');
  if (postId) await loadPost();
  renderPreview();
  updateSlugHint();
  updateStateLabel();
  updateLiveLink();
})();