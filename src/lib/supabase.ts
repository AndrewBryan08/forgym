import { createClient } from '@supabase/supabase-js';

const urlSupabase = import.meta.env.VITE_SUPABASE_URL as string;
const kunciAnon = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(urlSupabase, kunciAnon);
