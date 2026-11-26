import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || 'https://cnhnmjgnjuiucjnrptqt.supabase.co').trim();
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNuaG5tamduanVpdWNqbnJwdHF0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA4NzMwNTcsImV4cCI6MjEwNjQ0OTA1N30.pBYGpMI3O28WkOYkVkiPE6usn7BmT0cU5iW4PA_fmYM').trim();

function sanitizeUrl(url: string): string {
  let clean = url.replace(/["']/g, '').trim();
  if (clean.endsWith('/')) clean = clean.slice(0, -1);
  if (clean.endsWith('/rest/v1')) clean = clean.slice(0, -8);
  if (clean.endsWith('/')) clean = clean.slice(0, -1);
  return clean;
}

export const SUPABASE_URL = sanitizeUrl(rawUrl);
export const SUPABASE_ANON_KEY = rawKey.replace(/["']/g, '').trim();

export const BUCKETS = {
  avatars: 'avatars',
  machineImages: 'machine-images',
  progressPhotos: 'progress-photos',
} as const;

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
