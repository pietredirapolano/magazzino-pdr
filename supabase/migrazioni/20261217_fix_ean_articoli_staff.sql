-- 17/12/2026 — applicata sul DB live (migrazione fix_ean_articoli_solo_staff)
-- U1: permette allo staff di salvare i codici EAN (la policy art_upd limita già a is_staff())
grant update (ean) on public.articoli to authenticated;

-- U2: la tabella base articoli si legge solo dallo staff;
-- gli altri ruoli leggono v_articoli (vista mascherata per ruolo, security definer)
drop policy if exists art_sel on public.articoli;
create policy art_sel on public.articoli for select using (is_staff());
