import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  import.meta.env.PUBLIC_SUPABASE_URL,
  import.meta.env.PUBLIC_SUPABASE_ANON_KEY
);

export async function requireAuth() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    window.location.href = '/admin/login';
    return null;
  }
  return data.session;
}

export async function logout() {
  await supabase.auth.signOut();
  window.location.href = '/admin/login';
}