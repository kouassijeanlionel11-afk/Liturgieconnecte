import { createClient } from '@supabase/supabase-js';

// Projet Supabase de Liturgieconnecté (table « kv », la même que la première version).
// La clé « publishable » est faite pour le navigateur ; les droits sont fixés par les règles RLS :
// seuls les responsables connectés lisent et écrivent.
const URL = import.meta.env.VITE_SUPABASE_URL || 'https://cdpxukcgvtomlouqzeow.supabase.co';
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_r0MNK9-bQ2yj8mZc3HFLpw_3TlUyWJx';

export const supabase = createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true } });
