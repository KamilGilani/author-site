import { supabase } from './supabase-browser.js';

async function toWebp(file, maxSide = 1200, quality = 0.82) {
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    return blob && blob.type === 'image/webp' ? blob : file;
  } catch {
    return file;
  }
}

export async function uploadCover(file) {
  const blob = await toWebp(file);
  const isWebp = blob.type === 'image/webp';
  const ext = isWebp ? 'webp' : file.name.split('.').pop().toLowerCase();
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage.from('covers').upload(path, blob, {
    cacheControl: '31536000',
    upsert: false,
    contentType: isWebp ? 'image/webp' : file.type,
  });
  if (error) throw error;
  return supabase.storage.from('covers').getPublicUrl(path).data.publicUrl;
}