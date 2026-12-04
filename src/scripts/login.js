import { supabase } from '../lib/supabase-browser.js';

const form = document.getElementById('login-form');
const errorEl = document.getElementById('error');

supabase.auth.getSession().then(({ data }) => {
  if (data.session) window.location.href = '/admin';
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorEl.classList.add('hidden');
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    errorEl.textContent = 'Login failed. Check your email and password.';
    errorEl.classList.remove('hidden');
    return;
  }
  window.location.href = '/admin';
});