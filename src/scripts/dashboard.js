import { supabase, requireAuth, logout } from '../lib/supabase-browser.js';

const app = document.getElementById('app');
const postsEl = document.getElementById('posts');
const booksEl = document.getElementById('books');

function esc(text = '') {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function row({ id, title, meta, editHref, table }) {
  return `
    <li class="flex flex-wrap items-center justify-between gap-3 py-4">
      <div class="min-w-0">
        <p class="font-medium break-words">${esc(title)}</p>
        <p class="text-ash text-sm">${meta}</p>
      </div>
      <div class="flex gap-5 text-sm shrink-0">
        <a href="${editHref}" class="hover:text-crimson">Edit</a>
        <button data-delete="${table}" data-id="${id}" class="text-ash hover:text-crimson">Delete</button>
      </div>
    </li>`;
}

async function load() {
  const [posts, books] = await Promise.all([
    supabase.from('posts').select('id, title, slug, published').order('created_at', { ascending: false }),
    supabase.from('books').select('id, title, published_year').order('sort_order'),
  ]);

  const postRows = (posts.data || []).map((p) =>
    row({
      id: p.id,
      title: p.title,
      meta: `${p.published ? 'Published' : 'Draft'} · /blog/${esc(p.slug)}`,
      editHref: `/admin/post?id=${p.id}`,
      table: 'posts',
    })
  );
  postsEl.innerHTML = postRows.length ? postRows.join('') : '<li class="py-4 text-ash">No posts yet.</li>';

  const bookRows = (books.data || []).map((b) =>
    row({
      id: b.id,
      title: b.title,
      meta: b.published_year ? String(b.published_year) : '',
      editHref: `/admin/book?id=${b.id}`,
      table: 'books',
    })
  );
  booksEl.innerHTML = bookRows.length ? bookRows.join('') : '<li class="py-4 text-ash">No books yet.</li>';
}

document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-delete]');
  if (!btn) return;
  if (!confirm('Delete this item? This cannot be undone.')) return;

  const { error } = await supabase.from(btn.dataset.delete).delete().eq('id', btn.dataset.id);
  if (error) {
    alert('Could not delete: ' + error.message);
    return;
  }
  load();
});

(async () => {
  const session = await requireAuth();
  if (!session) return;
  app.classList.remove('hidden');
  document.getElementById('logout').addEventListener('click', logout);
  load();
})();