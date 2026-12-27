// Connexion à Supabase. La clé "publishable" peut être dans le navigateur (les règles RLS protègent les données).
// Ne mets JAMAIS la clé secrète / service_role ici.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

export const supabase = createClient(
  "https://ndiztflygnasrrfmnujx.supabase.co",
  "sb_publishable_dY-hO8a1nEAtrP9wdN16sw_ccBiv_t1"
);
