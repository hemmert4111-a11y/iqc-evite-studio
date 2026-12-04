import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

const isPlaceholderUrl =
  !supabaseUrl ||
  supabaseUrl === 'https://supabase.co' ||
  supabaseUrl.includes('your-project-ref');

const isPlaceholderKey =
  !supabaseAnonKey ||
  supabaseAnonKey.includes('paste_your_') ||
  supabaseAnonKey.length < 20;

export const isSupabaseConfigured = !isPlaceholderUrl && !isPlaceholderKey;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
