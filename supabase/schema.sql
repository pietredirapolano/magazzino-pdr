-- =====================================================================
--  Magazzino PDR — schema Supabase
--  Incollare tutto nello SQL Editor di Supabase ed eseguire una volta.
--  Ruoli: attesa (appena registrato, non vede nulla), admin, pdr,
--         agente (consultazione + impegnative), rivenditore (consultazione)
--  Il PRIMO utente che si registra diventa automaticamente amministratore.
-- =====================================================================

-- ---------- profili utente ----------
create table if not exists public.profili (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  nome text,
  ruolo text not null default 'attesa'
    check (ruolo in ('attesa','admin','pdr','agente','rivenditore')),
  creato_il timestamptz not null default now()
);
alter table public.profili enable row level security;

create or replace function public.mio_ruolo() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select ruolo from public.profili where id = auth.uid()), 'attesa')
$$;
create or replace function public.mio_nome() returns text
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(nome,''), email, 'Utente') from public.profili where id = auth.uid()
$$;
create or replace function public.is_staff() returns boolean
language sql stable as $$ select public.mio_ruolo() in ('admin','pdr') $$;
create or replace function public.puo_vedere() returns boolean
language sql stable as $$ select public.mio_ruolo() <> 'attesa' $$;

drop policy if exists profili_sel on public.profili;
create policy profili_sel on public.profili for select
  using (id = auth.uid() or public.mio_ruolo() = 'admin');

-- nuovo utente -> profilo (il primo diventa admin)
create or replace function public.nuovo_utente() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profili (id, email, nome, ruolo)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'nome', ''),
          case when exists (select 1 from public.profili where ruolo = 'admin') then 'attesa' else 'admin' end)
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.nuovo_utente();

create or replace function public.r6(x numeric) returns numeric
language sql immutable as $$ select trim_scale(round(x, 6)) $$;

-- ---------- registro modifiche ----------
create table if not exists public.registro (
  id bigint generated always as identity primary key,
  ts timestamptz not null default now(),
  uid uuid default auth.uid(),
  chi text,
  cosa text,
  art text,
  n text,
  det text
);
alter table public.registro enable row level security;
drop policy if exists registro_sel on public.registro;
create policy registro_sel on public.registro for select using (public.is_staff());

create or replace function public.scrivi_registro(p_cosa text, p_art text, p_n text, p_det text) returns void
language sql security definer set search_path = public as $$
  insert into public.registro (uid, chi, cosa, art, n, det)
  values (auth.uid(), public.mio_nome(), p_cosa, p_art, p_n, p_det)
$$;
revoke execute on function public.scrivi_registro(text,text,text,text) from public, anon, authenticated;

-- ---------- materiali ----------
create table if not exists public.materiali (
  cod text primary key,
  nome text default '',
  note text default '',
  da_verificare boolean not null default false,
  cod_prec text,
  creato_da uuid default auth.uid(),
  creato_chi text,
  creato_il timestamptz not null default now(),
  mod_da uuid,
  mod_chi text,
  mod_il timestamptz
);
alter table public.materiali enable row level security;
alter table public.materiali add column if not exists foto text;
alter table public.materiali add column if not exists link text;
alter table public.materiali add column if not exists album text;   -- album Google Foto
alter table public.materiali add column if not exists foto_chi text;
alter table public.materiali add column if not exists foto_il timestamptz;
drop policy if exists mat_sel on public.materiali;
drop policy if exists mat_ins on public.materiali;
drop policy if exists mat_upd on public.materiali;
drop policy if exists mat_del on public.materiali;
create policy mat_sel on public.materiali for select using (public.puo_vedere());
create policy mat_ins on public.materiali for insert with check (public.is_staff());
create policy mat_upd on public.materiali for update using (public.is_staff()) with check (public.is_staff());
create policy mat_del on public.materiali for delete using (public.mio_ruolo() = 'admin');

create or replace function public.in_import() returns boolean
language sql stable as $$ select coalesce(current_setting('pdr.import', true), '') = '1' $$;

create or replace function public.trg_materiali() returns trigger
language plpgsql security definer set search_path = public as $$
declare d text := '';
begin
  if public.in_import() then return new; end if;
  if tg_op = 'INSERT' then
    new.creato_da := auth.uid(); new.creato_chi := public.mio_nome(); new.creato_il := now();
    if auth.uid() is not null then
      perform public.scrivi_registro('materiale', null, null, new.cod || coalesce(' — ' || nullif(new.nome,''), ''));
    end if;
    return new;
  end if;
  if new.cod is distinct from old.cod then
    if public.mio_ruolo() <> 'admin' then
      raise exception 'Solo l''amministratore può cambiare il codice del materiale';
    end if;
    new.cod_prec := old.cod;
    d := d || 'codice: ' || old.cod || ' → ' || new.cod || '; ';
  end if;
  if new.nome is distinct from old.nome then d := d || 'nome: ' || coalesce(nullif(old.nome,''),'—') || ' → ' || coalesce(nullif(new.nome,''),'—') || '; '; new.da_verificare := false; end if;
  if new.note is distinct from old.note then d := d || 'note aggiornate; '; end if;
  if new.link is distinct from old.link then d := d || 'link al sito: ' || coalesce(new.link,'tolto') || '; '; end if;
  if new.album is distinct from old.album then d := d || 'album foto: ' || coalesce(new.album,'tolto') || '; '; end if;
  if new.foto is distinct from old.foto then
    if new.foto is null and public.mio_ruolo() <> 'admin' then
      raise exception 'Solo l''amministratore può rimuovere la foto';
    end if;
    if new.foto is null then new.foto_chi := null; new.foto_il := null; d := d || 'foto rimossa; ';
    else new.foto_chi := public.mio_nome(); new.foto_il := now(); d := d || case when old.foto is null then 'prima foto; ' else 'foto sostituita; ' end; end if;
  end if;
  new.mod_da := auth.uid(); new.mod_chi := public.mio_nome(); new.mod_il := now();
  if d <> '' then perform public.scrivi_registro('matmod', null, null, new.cod || ': ' || rtrim(d, '; ')); end if;
  return new;
end $$;
drop trigger if exists materiali_trg on public.materiali;
create trigger materiali_trg before insert or update on public.materiali
  for each row execute function public.trg_materiali();

-- ---------- articoli ----------
create table if not exists public.articoli (
  id text primary key,
  riga int,
  n text not null,
  cod text,
  mat text references public.materiali(cod) on update cascade on delete set null,
  um text default 'PZ',
  fin text,
  tip text,
  sc text,
  l numeric, h numeric, sp numeric,
  g jsonb not null default '{}'::jsonb,   -- giacenze per posizione {"H03": 12, ...}
  foto text,                              -- percorso nello storage "foto"
  foto_da uuid, foto_chi text, foto_il timestamptz,
  creato_da uuid, creato_chi text, creato_il timestamptz default now(),
  mod_da uuid, mod_chi text, mod_il timestamptz,
  agg timestamptz not null default now()  -- cambia a ogni operazione (aggiorna le altre schermate)
);
alter table public.articoli add column if not exists link text;   -- pagina del prodotto sul sito
alter table public.articoli add column if not exists minimo numeric check (minimo is null or minimo >= 0);   -- scorta minima
-- codifica PDR: il codice principale resta in "cod", composto da questi campi; il codice vecchio va in cod_sito
alter table public.articoli add column if not exists cod_sito text;   -- codice precedente / codice sul sito
alter table public.articoli add column if not exists scelta text;     -- sigla scelta (PR, ST, LM, …)
alter table public.articoli add column if not exists formato text;    -- mattonelle: 1224, COMP40…; mosaici: QU050050S, SP020075…
alter table public.articoli add column if not exists spess int;       -- spessore in mm (mattonelle)
alter table public.articoli add column if not exists finit text;      -- sigla finitura (MO, CI, LE…)
alter table public.articoli add column if not exists modello text;    -- lavabi e piatti: SH012, TR056, VA250…
alter table public.articoli add column if not exists variante text;   -- lavabi: SL, SM, 62…; piatti: 080120
alter table public.articoli add column if not exists lotto text;      -- solo staff
alter table public.articoli add column if not exists rif_forn text;   -- riferimento scelta del fornitore, solo staff
alter table public.articoli enable row level security;
drop policy if exists art_sel on public.articoli;
drop policy if exists art_ins on public.articoli;
drop policy if exists art_upd on public.articoli;
drop policy if exists art_del on public.articoli;
create policy art_sel on public.articoli for select using (public.puo_vedere());
create policy art_ins on public.articoli for insert with check (public.is_staff());
create policy art_upd on public.articoli for update using (public.is_staff()) with check (public.is_staff());
create policy art_del on public.articoli for delete using (public.mio_ruolo() = 'admin');
-- le giacenze (g) si cambiano solo con le operazioni (funzioni op_*), non a mano
revoke update on public.articoli from authenticated, anon;
grant update (n, cod, mat, um, fin, tip, sc, l, h, sp, foto, link, minimo,
  cod_sito, scelta, formato, spess, finit, modello, variante, lotto, rif_forn) on public.articoli to authenticated;
revoke insert on public.articoli from anon;

create or replace function public.trg_articoli() returns trigger
language plpgsql security definer set search_path = public as $$
declare d text := '';
begin
  if public.in_import() then new.agg := now(); return new; end if;
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      new.creato_da := auth.uid(); new.creato_chi := public.mio_nome(); new.creato_il := now();
      if public.mio_ruolo() <> 'admin' then new.g := '{}'::jsonb; end if;
      perform public.scrivi_registro('articolo', new.id, new.n, concat_ws(' · ', new.cod, new.mat, new.fin));
    end if;
    return new;
  end if;
  -- operazioni massive (rinomina/elimina tipologia): un'unica riga di registro scritta dalla funzione
  if current_setting('pdr.massivo', true) = '1' then new.agg := now(); return new; end if;
  if new.foto is distinct from old.foto then
    if new.foto is null and public.mio_ruolo() <> 'admin' then
      raise exception 'Solo l''amministratore può rimuovere la foto';
    end if;
    if new.foto is null then
      new.foto_da := null; new.foto_chi := null; new.foto_il := null;
      perform public.scrivi_registro('foto', new.id, new.n, 'foto rimossa');
    else
      new.foto_da := auth.uid(); new.foto_chi := public.mio_nome(); new.foto_il := now();
      perform public.scrivi_registro('foto', new.id, new.n, case when old.foto is null then 'prima foto' else 'foto sostituita' end);
    end if;
  end if;
  if new.n   is distinct from old.n   then d := d || 'nome: '      || coalesce(old.n,'—')   || ' → ' || coalesce(new.n,'—')   || '; '; end if;
  if new.cod is distinct from old.cod then d := d || 'ID: '        || coalesce(old.cod,'—') || ' → ' || coalesce(new.cod,'—') || '; '; end if;
  if new.tip is distinct from old.tip then d := d || 'tipologia: ' || coalesce(old.tip,'—') || ' → ' || coalesce(new.tip,'—') || '; '; end if;
  if new.fin is distinct from old.fin then d := d || 'finitura: '  || coalesce(old.fin,'—') || ' → ' || coalesce(new.fin,'—') || '; '; end if;
  if new.um  is distinct from old.um  then d := d || 'UM: '        || coalesce(old.um,'—')  || ' → ' || coalesce(new.um,'—')  || '; '; end if;
  if new.sc  is distinct from old.sc  then d := d || 'scelta: '    || coalesce(old.sc,'—')  || ' → ' || coalesce(new.sc,'—')  || '; '; end if;
  if new.l   is distinct from old.l   then d := d || 'L: '  || coalesce(old.l::text,'—')  || ' → ' || coalesce(new.l::text,'—')  || '; '; end if;
  if new.h   is distinct from old.h   then d := d || 'H: '  || coalesce(old.h::text,'—')  || ' → ' || coalesce(new.h::text,'—')  || '; '; end if;
  if new.sp  is distinct from old.sp  then d := d || 'SP: ' || coalesce(old.sp::text,'—') || ' → ' || coalesce(new.sp::text,'—') || '; '; end if;
  if new.link is distinct from old.link then d := d || 'link al sito: ' || coalesce(new.link,'tolto') || '; '; end if;
  if new.minimo is distinct from old.minimo then d := d || 'scorta minima: ' || coalesce(old.minimo::text,'—') || ' → ' || coalesce(new.minimo::text,'—') || '; '; end if;
  if new.cod_sito is distinct from old.cod_sito then d := d || 'codice sito: ' || coalesce(old.cod_sito,'—') || ' → ' || coalesce(new.cod_sito,'—') || '; '; end if;
  if new.lotto is distinct from old.lotto then d := d || 'lotto: ' || coalesce(old.lotto,'—') || ' → ' || coalesce(new.lotto,'—') || '; '; end if;
  if new.rif_forn is distinct from old.rif_forn then d := d || 'rif. fornitore: ' || coalesce(old.rif_forn,'—') || ' → ' || coalesce(new.rif_forn,'—') || '; '; end if;
  -- il cambio materiale per cascata da un cambio codice non si registra come modifica scheda
  if new.mat is distinct from old.mat and exists (select 1 from public.materiali where cod = old.mat) then
    d := d || 'materiale: ' || coalesce(old.mat,'—') || ' → ' || coalesce(new.mat,'—') || '; ';
  end if;
  if d <> '' then
    new.mod_da := auth.uid(); new.mod_chi := public.mio_nome(); new.mod_il := now();
    perform public.scrivi_registro('scheda', new.id, new.n, rtrim(d, '; '));
  end if;
  new.agg := now();
  return new;
end $$;
drop trigger if exists articoli_trg on public.articoli;
create trigger articoli_trg before insert or update on public.articoli
  for each row execute function public.trg_articoli();

-- eliminazione articolo (solo admin, per la policy art_del): resta traccia nel registro
create or replace function public.trg_articoli_del() returns trigger
language plpgsql security definer set search_path = public as $$
declare tot numeric;
begin
  select coalesce(sum(value::numeric), 0) into tot from jsonb_each_text(old.g);
  perform public.scrivi_registro('eliminato', old.id, old.n,
    concat_ws(' · ', old.cod, old.mat, old.fin, 'giacenza al momento: ' || public.r6(tot) || ' ' || coalesce(old.um, '')));
  return old;
end $$;
-- ---------- impegnative e ordini fornitori ----------
create table if not exists public.impegnative (
  id bigint generated always as identity primary key,
  art text not null references public.articoli(id) on delete cascade,
  venditore text, conferma text,
  q numeric not null check (q > 0),
  data date not null default current_date,
  creato_da uuid default auth.uid(), creato_chi text,
  creato_il timestamptz not null default now()
);
alter table public.impegnative enable row level security;
drop policy if exists imp_sel on public.impegnative;
create policy imp_sel on public.impegnative for select using (public.is_staff() or (public.mio_ruolo() = 'agente' and creato_da = auth.uid()));
revoke insert, update, delete on public.impegnative from authenticated, anon;

create table if not exists public.ordini (
  id bigint generated always as identity primary key,
  art text not null references public.articoli(id) on delete cascade,
  fornitore text, rif text,
  q numeric not null check (q > 0),
  data_prevista date,
  creato_da uuid default auth.uid(), creato_chi text,
  creato_il timestamptz not null default now()
);
alter table public.ordini add column if not exists magazzino text;   -- FI = Firenze, TIVOLI = Tivoli
do $$ begin
  alter table public.ordini add constraint ordini_magazzino_chk check (magazzino in ('FI','TIVOLI'));
exception when duplicate_object then null; end $$;
alter table public.ordini enable row level security;
drop policy if exists ord_sel on public.ordini;
create policy ord_sel on public.ordini for select using (public.is_staff());
revoke insert, update, delete on public.ordini from authenticated, anon;

-- ---------- movimenti ----------
create table if not exists public.movimenti (
  id bigint generated always as identity primary key,
  ts timestamptz not null default now(),
  uid uuid, chi text,
  t text not null, art text, n text, um text,
  q numeric, p text, prima numeric, dopo numeric,
  v text, c text, dt date, nota text
);
alter table public.movimenti enable row level security;
drop policy if exists mov_sel on public.movimenti;
create policy mov_sel on public.movimenti for select using (public.is_staff());
revoke insert, update, delete on public.movimenti from authenticated, anon;

-- ---------- viste per tutti i ruoli (solo totali, nessun nome di cliente o fornitore) ----------
-- agenti e rivenditori ricevono solo la disponibilità totale (niente giacenze per posizione, impegnato, ordinato)
drop view if exists public.v_articoli;
create view public.v_articoli as
  select a.id, a.riga, a.n, a.cod, a.mat, a.um, a.fin, a.tip, a.sc, a.l, a.h, a.sp,
    case when public.is_staff() then a.g else '{}'::jsonb end as g,
    a.foto, a.foto_da, a.foto_chi, a.foto_il, a.creato_da, a.creato_chi, a.creato_il, a.mod_da, a.mod_chi, a.mod_il, a.agg, a.link,
    case when public.is_staff() then t.imp end as imp_tot,
    case when public.is_staff() then t.ord end as ord_tot,
    case when public.is_staff() then t.prossimo end as prossimo,
    public.r6(t.fis - t.imp) as disp,
    case when public.is_staff() then a.minimo end as minimo,
    a.cod_sito, a.scelta, a.formato, a.spess, a.finit, a.modello, a.variante,
    case when public.is_staff() then a.lotto end as lotto,
    case when public.is_staff() then a.rif_forn end as rif_forn
  from public.articoli a
  cross join lateral (select
    (select coalesce(sum(value::numeric), 0) from jsonb_each_text(a.g)) as fis,
    coalesce((select sum(q) from public.impegnative i where i.art = a.id), 0) as imp,
    coalesce((select sum(q) from public.ordini o where o.art = a.id), 0) as ord,
    (select min(data_prevista) from public.ordini o where o.art = a.id) as prossimo) t
  where public.puo_vedere();
drop view if exists public.v_arrivi;
create view public.v_arrivi as
  select o.id, o.art, o.q, o.data_prevista from public.ordini o where public.is_staff();
grant select on public.v_articoli, public.v_arrivi to authenticated;
revoke select on public.v_articoli, public.v_arrivi from anon;


-- ---------- operazioni (unico modo di cambiare giacenze, impegnative e ordini) ----------
create or replace function public._mov(p_t text, a public.articoli, p_q numeric, p_p text, p_prima numeric, p_dopo numeric,
  p_v text, p_c text, p_dt date, p_nota text) returns void
language sql security definer set search_path = public as $$
  insert into public.movimenti (uid, chi, t, art, n, um, q, p, prima, dopo, v, c, dt, nota)
  values (auth.uid(), public.mio_nome(), p_t, a.id, a.n, a.um, p_q, p_p, p_prima, p_dopo, p_v, p_c, p_dt, nullif(p_nota,''))
$$;
revoke execute on function public._mov(text, public.articoli, numeric, text, numeric, numeric, text, text, date, text) from public, anon, authenticated;

create or replace function public._setg(p_art text, p_pos text, p_val numeric) returns void
language sql security definer set search_path = public as $$
  update public.articoli set
    g = case when public.r6(p_val) = 0 then g - p_pos else jsonb_set(g, array[p_pos], to_jsonb(public.r6(p_val))) end,
    agg = now()
  where id = p_art
$$;
revoke execute on function public._setg(text, text, numeric) from public, anon, authenticated;

create or replace function public.op_stock(p_art text, p_tipo text, p_pos text, p_q numeric, p_nota text default null)
returns numeric language plpgsql security definer set search_path = public as $$
declare a public.articoli; cur numeric; nv numeric;
begin
  if not public.is_staff() then raise exception 'Operazione non consentita al tuo ruolo'; end if;
  if p_tipo not in ('carico','scarico','conta') then raise exception 'Tipo non valido'; end if;
  if coalesce(p_pos,'') = '' then raise exception 'Scegli la posizione'; end if;
  if to_regclass('public.zone') is not null and not exists (select 1 from public.zone where cod = p_pos) then raise exception 'Zona inesistente: %', p_pos; end if;
  if p_q is null or p_q < 0 or (p_tipo <> 'conta' and p_q = 0) then raise exception 'Quantità non valida'; end if;
  select * into a from public.articoli where id = p_art for update;
  if not found then raise exception 'Articolo non trovato'; end if;
  cur := coalesce((a.g ->> p_pos)::numeric, 0);
  nv := case p_tipo when 'carico' then cur + p_q when 'scarico' then cur - p_q else p_q end;
  if nv < -0.000001 then raise exception 'In questa posizione ci sono solo % %', public.r6(cur), a.um; end if;
  perform public._setg(p_art, p_pos, nv);
  perform public._mov(p_tipo, a, p_q, p_pos, cur, public.r6(nv), null, null, null, p_nota);
  return nv;
end $$;

create or replace function public.op_impegna(p_art text, p_venditore text, p_conferma text, p_q numeric, p_nota text default null)
returns bigint language plpgsql security definer set search_path = public as $$
declare a public.articoli; nid bigint;
begin
  if public.mio_ruolo() not in ('admin','pdr','agente') then raise exception 'Operazione non consentita al tuo ruolo'; end if;
  if p_q is null or p_q <= 0 then raise exception 'Quantità non valida'; end if;
  if coalesce(trim(p_venditore),'') = '' then raise exception 'Indica il venditore o l''agente'; end if;
  select * into a from public.articoli where id = p_art;
  if not found then raise exception 'Articolo non trovato'; end if;
  insert into public.impegnative (art, venditore, conferma, q, creato_da, creato_chi)
  values (p_art, trim(p_venditore), nullif(trim(p_conferma),''), p_q, auth.uid(), public.mio_nome()) returning id into nid;
  update public.articoli set agg = now() where id = p_art;
  perform public._mov('impegnativa', a, p_q, null, null, null, trim(p_venditore), nullif(trim(p_conferma),''), null, p_nota);
  return nid;
end $$;

create or replace function public.op_annulla_imp(p_id bigint)
returns void language plpgsql security definer set search_path = public as $$
declare i public.impegnative; a public.articoli;
begin
  select * into i from public.impegnative where id = p_id for update;
  if not found then raise exception 'Impegnativa non trovata'; end if;
  if not (public.is_staff() or (public.mio_ruolo() = 'agente' and i.creato_da = auth.uid())) then
    raise exception 'Puoi annullare solo le tue impegnative';
  end if;
  select * into a from public.articoli where id = i.art;
  delete from public.impegnative where id = p_id;
  update public.articoli set agg = now() where id = i.art;
  perform public._mov('annullata', a, i.q, null, null, null, i.venditore, i.conferma, null, null);
end $$;

create or replace function public.op_evadi_imp(p_id bigint, p_pos text)
returns void language plpgsql security definer set search_path = public as $$
declare i public.impegnative; a public.articoli; cur numeric;
begin
  if not public.is_staff() then raise exception 'Operazione non consentita al tuo ruolo'; end if;
  select * into i from public.impegnative where id = p_id for update;
  if not found then raise exception 'Impegnativa non trovata'; end if;
  select * into a from public.articoli where id = i.art for update;
  cur := coalesce((a.g ->> p_pos)::numeric, 0);
  if i.q > cur + 0.000001 then raise exception 'In questa posizione ci sono solo % %', public.r6(cur), a.um; end if;
  perform public._setg(a.id, p_pos, cur - i.q);
  delete from public.impegnative where id = p_id;
  perform public._mov('evasa', a, i.q, p_pos, cur, public.r6(cur - i.q), i.venditore, i.conferma, null, null);
end $$;

drop function if exists public.op_ordine(text,text,text,numeric,date,text);
create or replace function public.op_ordine(p_art text, p_fornitore text, p_rif text, p_q numeric, p_data date, p_nota text default null, p_mag text default null)
returns bigint language plpgsql security definer set search_path = public as $$
declare a public.articoli; nid bigint;
begin
  if p_mag is null or p_mag not in ('FI','TIVOLI') then raise exception 'Indica il magazzino di arrivo (Firenze o Tivoli)'; end if;
  if not public.is_staff() then raise exception 'Operazione non consentita al tuo ruolo'; end if;
  if p_q is null or p_q <= 0 then raise exception 'Quantità non valida'; end if;
  if coalesce(trim(p_fornitore),'') = '' then raise exception 'Indica il fornitore'; end if;
  if to_regclass('public.fornitori') is not null and exists (select 1 from public.fornitori) then
    select nome into p_fornitore from public.fornitori where upper(btrim(nome)) = upper(btrim(p_fornitore));
    if not found then raise exception 'Fornitore non in elenco: chiedi all''amministratore di aggiungerlo'; end if;
  end if;
  if p_data is null then raise exception 'Indica la data presunta'; end if;
  if p_data < current_date - 365 or p_data > current_date + 1095 then raise exception 'Data presunta non plausibile (%): controlla l''anno', to_char(p_data, 'DD/MM/YYYY'); end if;
  select * into a from public.articoli where id = p_art;
  if not found then raise exception 'Articolo non trovato'; end if;
  insert into public.ordini (art, fornitore, rif, q, data_prevista, creato_da, creato_chi, magazzino)
  values (p_art, trim(p_fornitore), nullif(trim(p_rif),''), p_q, p_data, auth.uid(), public.mio_nome(), p_mag) returning id into nid;
  update public.articoli set agg = now() where id = p_art;
  perform public._mov('ordine', a, p_q, null, null, null, trim(p_fornitore), nullif(trim(p_rif),''), p_data,
    concat_ws(' · ', 'arriva a ' || case p_mag when 'TIVOLI' then 'Tivoli' else 'Firenze' end, nullif(trim(p_nota),'')));
  return nid;
end $$;

create or replace function public.op_arrivo(p_id bigint, p_pos text, p_q numeric)
returns void language plpgsql security definer set search_path = public as $$
declare o public.ordini; a public.articoli; cur numeric; resto numeric;
begin
  if not public.is_staff() then raise exception 'Operazione non consentita al tuo ruolo'; end if;
  if coalesce(p_pos,'') = '' then raise exception 'Scegli la posizione'; end if;
  if to_regclass('public.zone') is not null and not exists (select 1 from public.zone where cod = p_pos) then raise exception 'Zona inesistente: %', p_pos; end if;
  if p_q is null or p_q <= 0 then raise exception 'Quantità non valida'; end if;
  select * into o from public.ordini where id = p_id for update;
  if not found then raise exception 'Ordine non trovato'; end if;
  select * into a from public.articoli where id = o.art for update;
  cur := coalesce((a.g ->> p_pos)::numeric, 0);
  perform public._setg(a.id, p_pos, cur + p_q);
  resto := public.r6(o.q - p_q);
  if resto > 0 then update public.ordini set q = resto where id = p_id; else delete from public.ordini where id = p_id; end if;
  perform public._mov('arrivo', a, p_q, p_pos, cur, public.r6(cur + p_q), o.fornitore, o.rif, o.data_prevista,
    case when resto > 0 then 'restano ' || public.r6(resto) || ' in arrivo' end);
end $$;

-- cambio magazzino di arrivo di un ordine (staff), tracciato nel registro
create or replace function public.op_ord_mag(p_id bigint, p_mag text)
returns void language plpgsql security definer set search_path = public as $$
declare o public.ordini; a public.articoli;
begin
  if not public.is_staff() then raise exception 'Operazione non consentita al tuo ruolo'; end if;
  if p_mag is null or p_mag not in ('FI','TIVOLI') then raise exception 'Magazzino non valido'; end if;
  select * into o from public.ordini where id = p_id for update;
  if not found then raise exception 'Ordine non trovato'; end if;
  if o.magazzino is not distinct from p_mag then return; end if;
  select * into a from public.articoli where id = o.art;
  update public.ordini set magazzino = p_mag where id = p_id;
  perform public.scrivi_registro('ordmag', a.id, a.n, 'ordine ' || coalesce(o.fornitore,'') || coalesce(' ' || o.rif,'') || ': arriva a ' ||
    case p_mag when 'TIVOLI' then 'Tivoli' else 'Firenze' end || coalesce(' (prima ' || case o.magazzino when 'TIVOLI' then 'Tivoli' else 'Firenze' end || ')',''));
end $$;
revoke execute on function public.op_ord_mag(bigint,text) from public, anon;
grant execute on function public.op_ord_mag(bigint,text) to authenticated;

create or replace function public.op_annulla_ord(p_id bigint)
returns void language plpgsql security definer set search_path = public as $$
declare o public.ordini; a public.articoli;
begin
  if not public.is_staff() then raise exception 'Operazione non consentita al tuo ruolo'; end if;
  select * into o from public.ordini where id = p_id for update;
  if not found then raise exception 'Ordine non trovato'; end if;
  select * into a from public.articoli where id = o.art;
  delete from public.ordini where id = p_id;
  update public.articoli set agg = now() where id = o.art;
  perform public._mov('ordann', a, o.q, null, null, null, o.fornitore, o.rif, o.data_prevista, null);
end $$;

-- ---------- gestione utenti (solo amministratore) ----------
create or replace function public.set_ruolo(p_uid uuid, p_ruolo text)
returns void language plpgsql security definer set search_path = public as $$
declare pr public.profili;
begin
  if public.mio_ruolo() <> 'admin' then raise exception 'Solo l''amministratore assegna i ruoli'; end if;
  if p_ruolo not in ('attesa','admin','pdr','agente','rivenditore') then raise exception 'Ruolo non valido'; end if;
  if p_uid = auth.uid() and p_ruolo <> 'admin' then raise exception 'Non puoi togliere a te stesso il ruolo di amministratore'; end if;
  update public.profili set ruolo = p_ruolo where id = p_uid returning * into pr;
  perform public.scrivi_registro('ruolo', null, null, coalesce(nullif(pr.nome,''), pr.email) || ': ' || p_ruolo);
end $$;

create or replace function public.set_mio_nome(p_nome text)
returns void language sql security definer set search_path = public as $$
  update public.profili set nome = trim(p_nome) where id = auth.uid()
$$;

-- ---------- importazione dal vecchio Magazzino (solo amministratore) ----------
-- p: {"materiali":[...], "articoli":[...]} come nel file dati.json del pacchetto di esportazione
create or replace function public.importa_dati(p jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare m jsonb; a jsonb; i jsonb; nm int := 0; na int := 0; ni int := 0; nordi int := 0;
begin
  if public.mio_ruolo() <> 'admin' then raise exception 'Solo l''amministratore può importare'; end if;
  perform set_config('pdr.import', '1', true);
  for m in select * from jsonb_array_elements(coalesce(p->'materiali','[]')) loop
    insert into public.materiali (cod, nome, note, da_verificare)
    values (m->>'cod', coalesce(m->>'nome',''), coalesce(m->>'note',''), coalesce((m->>'verif')::boolean, false))
    on conflict (cod) do update set nome = excluded.nome, note = excluded.note, da_verificare = excluded.da_verificare;
    nm := nm + 1;
  end loop;
  for a in select * from jsonb_array_elements(coalesce(p->'articoli','[]')) loop
    if a->>'mat' is not null and not exists (select 1 from public.materiali where cod = a->>'mat') then
      insert into public.materiali (cod) values (a->>'mat');
    end if;
    insert into public.articoli (id, riga, n, cod, mat, um, fin, tip, sc, l, h, sp, g)
    values (a->>'id', (a->>'riga')::int, a->>'n', a->>'cod', a->>'mat', a->>'um', a->>'fin', a->>'tip', a->>'sc',
            (a->>'L')::numeric, (a->>'H')::numeric, (a->>'SP')::numeric, coalesce(a->'g','{}'::jsonb))
    on conflict (id) do update set riga = excluded.riga, n = excluded.n, cod = excluded.cod, mat = excluded.mat, um = excluded.um,
      fin = excluded.fin, tip = excluded.tip, sc = excluded.sc, l = excluded.l, h = excluded.h, sp = excluded.sp, g = excluded.g;
    na := na + 1;
    delete from public.impegnative where art = a->>'id' and creato_chi = 'Importazione';
    delete from public.ordini where art = a->>'id' and creato_chi = 'Importazione';
    for i in select * from jsonb_array_elements(coalesce(a->'imp','[]')) loop
      insert into public.impegnative (art, venditore, conferma, q, creato_chi)
      values (a->>'id', i->>'v', i->>'c', (i->>'q')::numeric, 'Importazione'); ni := ni + 1;
    end loop;
    for i in select * from jsonb_array_elements(coalesce(a->'ord','[]')) loop
      insert into public.ordini (art, fornitore, rif, q, data_prevista, creato_chi)
      values (a->>'id', i->>'f', i->>'r', (i->>'q')::numeric, nullif(i->>'dt','')::date, 'Importazione'); nordi := nordi + 1;
    end loop;
  end loop;
  perform set_config('pdr.import', '0', true);
  perform public.scrivi_registro('import', null, null, format('%s materiali, %s articoli, %s impegnative, %s ordini', nm, na, ni, nordi));
  return format('%s materiali, %s articoli, %s impegnative, %s ordini importati', nm, na, ni, nordi);
end $$;

grant execute on function public.op_stock(text,text,text,numeric,text), public.op_impegna(text,text,text,numeric,text),
  public.op_annulla_imp(bigint), public.op_evadi_imp(bigint,text), public.op_ordine(text,text,text,numeric,date,text,text),
  public.op_arrivo(bigint,text,numeric), public.op_annulla_ord(bigint), public.set_ruolo(uuid,text),
  public.set_mio_nome(text), public.importa_dati(jsonb), public.mio_ruolo(), public.mio_nome() to authenticated;
revoke execute on function public.op_stock(text,text,text,numeric,text), public.op_impegna(text,text,text,numeric,text),
  public.op_annulla_imp(bigint), public.op_evadi_imp(bigint,text), public.op_ordine(text,text,text,numeric,date,text,text),
  public.op_arrivo(bigint,text,numeric), public.op_annulla_ord(bigint), public.set_ruolo(uuid,text),
  public.set_mio_nome(text), public.importa_dati(jsonb) from anon, public;

-- ---------- permessi espliciti (i nuovi progetti Supabase non li danno più in automatico) ----------
grant usage on schema public to authenticated;
revoke all on public.profili, public.registro, public.materiali, public.articoli, public.impegnative, public.ordini, public.movimenti from anon;
grant select on public.profili, public.registro, public.materiali, public.articoli, public.impegnative, public.ordini, public.movimenti to authenticated;
grant insert, update, delete on public.materiali to authenticated;
grant insert, delete on public.articoli to authenticated;
grant update (n, cod, mat, um, fin, tip, sc, l, h, sp, foto, link, minimo,
  cod_sito, scelta, formato, spess, finit, modello, variante, lotto, rif_forn) on public.articoli to authenticated;
grant select on public.v_articoli, public.v_arrivi to authenticated;
-- nessuno può svuotare le tabelle (TRUNCATE ignora i permessi per riga)
revoke truncate, references, trigger on public.profili, public.registro, public.materiali, public.articoli, public.impegnative, public.ordini, public.movimenti from anon, authenticated;
revoke update, delete on public.profili, public.registro, public.impegnative, public.ordini, public.movimenti from anon, authenticated;
revoke insert on public.profili, public.registro, public.impegnative, public.ordini, public.movimenti from anon, authenticated;

-- ---------- foto (storage) ----------
insert into storage.buckets (id, name, public) values ('foto', 'foto', true) on conflict (id) do nothing;
drop policy if exists foto_sel on storage.objects;
create policy foto_sel on storage.objects for select to authenticated using (bucket_id = 'foto');
drop policy if exists foto_del on storage.objects;
create policy foto_del on storage.objects for delete to authenticated
  using (bucket_id = 'foto' and public.mio_ruolo() = 'admin');
drop policy if exists foto_ins on storage.objects;
drop policy if exists foto_upd on storage.objects;
create policy foto_ins on storage.objects for insert to authenticated
  with check (bucket_id = 'foto' and public.is_staff());
create policy foto_upd on storage.objects for update to authenticated
  using (bucket_id = 'foto' and public.is_staff());

-- ---------- aggiornamenti in tempo reale ----------
do $$ begin
  begin alter publication supabase_realtime add table public.articoli;   exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.materiali;  exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.movimenti;  exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.registro;   exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.profili;    exception when duplicate_object then null; end;
end $$;

drop trigger if exists articoli_del_trg on public.articoli;
create trigger articoli_del_trg after delete on public.articoli
  for each row execute function public.trg_articoli_del();

-- eliminazione materiale (solo admin, per la policy mat_del): resta traccia nel registro
create or replace function public.trg_materiali_del() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.scrivi_registro('matdel', null, null,
    old.cod || coalesce(' — ' || nullif(old.nome, ''), '') || ' (articoli rimasti senza materiale: ' ||
    (select count(*) from public.articoli where mat = old.cod) || ')');
  return old;
end $$;
drop trigger if exists materiali_del_trg on public.materiali;
create trigger materiali_del_trg before delete on public.materiali
  for each row execute function public.trg_materiali_del();


-- ---------- zone di stoccaggio (create ed eliminate solo dall'amministratore) ----------
create table if not exists public.zone (
  cod text primary key check (cod ~ '^[A-Z0-9_]+$'),
  nome text not null check (btrim(nome) <> ''),
  gruppo text not null default 'Altre zone',
  ord int not null default 0,
  creato_il timestamptz not null default now(),
  creato_da text
);
insert into public.zone (cod, nome, gruppo, ord)
select * from (values
  ('MOSTRA','MOSTRA','Mostra',10),
  ('H01','H01','Scaffalature H',20),
  ('H02','H02','Scaffalature H',30),
  ('H03','H03','Scaffalature H',40),
  ('H04','H04','Scaffalature H',50),
  ('H05','H05','Scaffalature H',60),
  ('H06','H06','Scaffalature H',70),
  ('H06UP','H06UP','Scaffalature H',80),
  ('H07','H07','Scaffalature H',90),
  ('H07UP','H07UP','Scaffalature H',100),
  ('H08','H08','Scaffalature H',110),
  ('H08UP','H08UP','Scaffalature H',120),
  ('H09','H09','Scaffalature H',130),
  ('H09UP','H09UP','Scaffalature H',140),
  ('H10','H10','Scaffalature H',150),
  ('H10UP','H10UP','Scaffalature H',160),
  ('H11','H11','Scaffalature H',170),
  ('H11UP','H11UP','Scaffalature H',180),
  ('H12','H12','Scaffalature H',190),
  ('H13','H13','Scaffalature H',200),
  ('H13UP','H13UP','Scaffalature H',210),
  ('H14','H14','Scaffalature H',220),
  ('H15','H15','Scaffalature H',230),
  ('H15UP','H15UP','Scaffalature H',240),
  ('H16','H16','Scaffalature H',250),
  ('H17','H17','Scaffalature H',260),
  ('H17UP','H17UP','Scaffalature H',270),
  ('H18','H18','Scaffalature H',280),
  ('H_A','H-A','Scaffalature H',290),
  ('H_B','H-B','Scaffalature H',300),
  ('HANGAR_CASSA_20','HANGAR CASSA 20','Hangar casse',310),
  ('HANGAR_CASSA_21','HANGAR CASSA 21','Hangar casse',320),
  ('HANGAR_CASSA_22','HANGAR CASSA 22','Hangar casse',330),
  ('HANGAR_CASSA_23','HANGAR CASSA 23','Hangar casse',340),
  ('HANGAR_CASSA_24','HANGAR CASSA 24','Hangar casse',350),
  ('HANGAR_CASSA_25','HANGAR CASSA 25','Hangar casse',360),
  ('CAPANNO_ATTREZZI','CAPANNO ATTREZZI','Esterno e altro',370),
  ('LOGGIA_1','LOGGIA#1','Logge',380),
  ('LOGGIA_2','LOGGIA#2','Logge',390),
  ('LOGGIA_3','LOGGIA#3','Logge',400),
  ('LOGGIA_4','LOGGIA#4','Logge',410),
  ('LOGGIA_5','LOGGIA#5','Logge',420),
  ('LOGGIA_6','LOGGIA#6','Logge',430),
  ('LOGGIA_7','LOGGIA#7','Logge',440),
  ('LOGGIA_8','LOGGIA#8','Logge',450),
  ('LOGGIA_9','LOGGIA#9','Logge',460),
  ('LOGGIA_10','LOGGIA#10','Logge',470),
  ('LOGGIA_11','LOGGIA#11','Logge',480),
  ('LOGGIA_12','LOGGIA#12','Logge',490),
  ('PIAZZALE','PIAZZALE','Esterno e altro',500),
  ('A','A','Altre zone',510),
  ('TIVOLI','TIVOLI (sede)','Sede Tivoli',520)
) v(cod, nome, gruppo, ord)
where not exists (select 1 from public.zone z where z.cod = v.cod);
-- zone già usate nelle giacenze ma non in elenco (sicurezza)
insert into public.zone (cod, nome, gruppo, ord)
select distinct k, replace(k,'_',' '), 'Altre zone', 9000 from public.articoli, jsonb_object_keys(g) k
where k ~ '^[A-Z0-9_]+$' and not exists (select 1 from public.zone z where z.cod = k);

alter table public.zone enable row level security;
drop policy if exists zone_sel on public.zone;
drop policy if exists zone_ins on public.zone;
drop policy if exists zone_del on public.zone;
create policy zone_sel on public.zone for select using (public.puo_vedere());
create policy zone_ins on public.zone for insert with check (public.mio_ruolo() = 'admin');
create policy zone_del on public.zone for delete using (public.mio_ruolo() = 'admin');
drop policy if exists zone_upd on public.zone;
create policy zone_upd on public.zone for update using (public.mio_ruolo() = 'admin') with check (public.mio_ruolo() = 'admin');
revoke all on public.zone from anon;
revoke update, truncate, references, trigger on public.zone from authenticated;
grant select, insert, delete on public.zone to authenticated;
grant update (nome, gruppo) on public.zone to authenticated;   -- rinomina (solo admin, vedi policy)

create or replace function public.trg_zone() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if tg_op = 'INSERT' then
    new.nome := btrim(new.nome); new.gruppo := coalesce(nullif(btrim(new.gruppo),''),'Altre zone');
    new.creato_da := public.mio_nome(); new.creato_il := now();
    if new.ord = 0 then select coalesce(max(ord),0) + 10 into new.ord from public.zone; end if;
    if exists (select 1 from public.zone where upper(nome) = upper(new.nome) and cod <> new.cod) then raise exception 'Esiste già una zona chiamata %', new.nome; end if;
    if auth.uid() is not null then perform public.scrivi_registro('zona', null, null, new.nome || ' (' || new.gruppo || ')'); end if;
    return new;
  end if;
  if tg_op = 'UPDATE' then
    if current_setting('pdr.massivo', true) = '1' then new.cod := old.cod; return new; end if;
    new.cod := old.cod; new.ord := old.ord; new.creato_il := old.creato_il; new.creato_da := old.creato_da;
    new.nome := btrim(new.nome); new.gruppo := coalesce(nullif(btrim(new.gruppo),''), old.gruppo);
    if new.nome = '' then raise exception 'Il nome della zona è obbligatorio'; end if;
    if exists (select 1 from public.zone where upper(nome) = upper(new.nome) and cod <> old.cod) then raise exception 'Esiste già una zona chiamata %', new.nome; end if;
    if new.nome is distinct from old.nome or new.gruppo is distinct from old.gruppo then
      perform public.scrivi_registro('zonamod', null, null, concat_ws('; ',
        case when new.nome is distinct from old.nome then 'nome: ' || old.nome || ' → ' || new.nome end,
        case when new.gruppo is distinct from old.gruppo then 'gruppo: ' || old.gruppo || ' → ' || new.gruppo end));
    end if;
    return new;
  end if;
  select count(*) into n from public.articoli where coalesce((g ->> old.cod)::numeric, 0) <> 0;
  if n > 0 then raise exception 'La zona % non è vuota: % articoli hanno giacenza qui. Spostali prima di eliminarla.', old.nome, n; end if;
  update public.articoli set g = g - old.cod where g ? old.cod;
  perform public.scrivi_registro('zonadel', null, null, old.nome || ' (' || old.gruppo || ')');
  return old;
end $$;
drop trigger if exists zone_trg on public.zone;
create trigger zone_trg before insert or update or delete on public.zone
  for each row execute function public.trg_zone();

do $$ begin
  begin alter publication supabase_realtime add table public.zone; exception when duplicate_object then null; end;
end $$;

-- pulizia: righe "Nuova zona" scritte dalla prima installazione (senza utente)
delete from public.registro where cosa = 'zona' and uid is null;

-- ---------- fornitori (aggiunti ed eliminati solo dall'amministratore) e materiali che forniscono ----------
create table if not exists public.fornitori (
  id bigint generated always as identity primary key,
  nome text not null check (btrim(nome) <> ''),
  contatto text, telefono text, email text, note text,
  creato_il timestamptz not null default now(), creato_chi text,
  mod_il timestamptz, mod_chi text
);
create unique index if not exists fornitori_nome_uq on public.fornitori (upper(btrim(nome)));
create table if not exists public.fornitore_materiali (
  forn bigint not null references public.fornitori(id) on delete cascade,
  mat text not null references public.materiali(cod) on update cascade on delete cascade,
  creato_il timestamptz not null default now(), creato_chi text,
  primary key (forn, mat)
);
alter table public.fornitori enable row level security;
alter table public.fornitore_materiali enable row level security;
drop policy if exists forn_sel on public.fornitori;
drop policy if exists forn_ins on public.fornitori;
drop policy if exists forn_upd on public.fornitori;
drop policy if exists forn_del on public.fornitori;
create policy forn_sel on public.fornitori for select using (public.is_staff());
create policy forn_ins on public.fornitori for insert with check (public.mio_ruolo() = 'admin');
create policy forn_upd on public.fornitori for update using (public.is_staff()) with check (public.is_staff());
create policy forn_del on public.fornitori for delete using (public.mio_ruolo() = 'admin');
drop policy if exists fm_sel on public.fornitore_materiali;
drop policy if exists fm_ins on public.fornitore_materiali;
drop policy if exists fm_del on public.fornitore_materiali;
create policy fm_sel on public.fornitore_materiali for select using (public.is_staff());
create policy fm_ins on public.fornitore_materiali for insert with check (public.is_staff());
create policy fm_del on public.fornitore_materiali for delete using (public.is_staff());
revoke all on public.fornitori, public.fornitore_materiali from anon;
revoke truncate, references, trigger on public.fornitori, public.fornitore_materiali from authenticated;
revoke update on public.fornitore_materiali from authenticated;
grant select, insert, update, delete on public.fornitori to authenticated;
grant select, insert, delete on public.fornitore_materiali to authenticated;

-- fornitori già presenti negli ordini e nei movimenti
insert into public.fornitori (nome, creato_chi)
select min(n), 'Importazione' from (
  select btrim(fornitore) n from public.ordini
  union all select btrim(v) from public.movimenti where t in ('ordine','arrivo','ordann')
) s where coalesce(n,'') <> '' and not exists (select 1 from public.fornitori f where upper(btrim(f.nome)) = upper(s.n))
group by upper(n);

create or replace function public.trg_fornitori() returns trigger
language plpgsql security definer set search_path = public as $$
declare d text := '';
begin
  if tg_op = 'INSERT' then
    new.nome := btrim(new.nome); new.creato_il := now();
    if auth.uid() is not null then
      new.creato_chi := public.mio_nome();
      perform public.scrivi_registro('fornitore', null, null, new.nome);
    end if;
    return new;
  elsif tg_op = 'UPDATE' then
    new.nome := btrim(new.nome); new.id := old.id; new.creato_il := old.creato_il; new.creato_chi := old.creato_chi;
    if new.nome is distinct from old.nome then
      if public.mio_ruolo() <> 'admin' then raise exception 'Solo l''amministratore può cambiare il nome del fornitore'; end if;
      update public.ordini set fornitore = new.nome where upper(btrim(fornitore)) = upper(old.nome);
      d := d || 'nome: ' || old.nome || ' → ' || new.nome || '; ';
    end if;
    if new.contatto is distinct from old.contatto then d := d || 'contatto: ' || coalesce(new.contatto,'tolto') || '; '; end if;
    if new.telefono is distinct from old.telefono then d := d || 'telefono: ' || coalesce(new.telefono,'tolto') || '; '; end if;
    if new.email is distinct from old.email then d := d || 'email: ' || coalesce(new.email,'tolta') || '; '; end if;
    if new.note is distinct from old.note then d := d || 'note: ' || coalesce(new.note,'tolte') || '; '; end if;
    if d = '' then return new; end if;
    new.mod_il := now(); new.mod_chi := public.mio_nome();
    perform public.scrivi_registro('fornmod', null, null, new.nome || ': ' || rtrim(d, '; '));
    return new;
  end if;
  perform public.scrivi_registro('forndel', null, null, old.nome ||
    ' (materiali collegati: ' || (select count(*) from public.fornitore_materiali where forn = old.id) ||
    case when to_regclass('public.fornitore_articoli') is not null then
      ', articoli collegati: ' || (select count(*) from public.fornitore_articoli where forn = old.id) else '' end ||
    ', ordini aperti: ' || (select count(*) from public.ordini where upper(btrim(fornitore)) = upper(old.nome)) || ')');
  return old;
end $$;
drop trigger if exists fornitori_trg on public.fornitori;
create trigger fornitori_trg before insert or update or delete on public.fornitori
  for each row execute function public.trg_fornitori();

create or replace function public.trg_forn_mat() returns trigger
language plpgsql security definer set search_path = public as $$
declare f text; m text;
begin
  if tg_op = 'INSERT' then
    new.creato_il := now(); new.creato_chi := public.mio_nome();
    select nome into f from public.fornitori where id = new.forn;
    select coalesce(nullif(nome,''), '') into m from public.materiali where cod = new.mat;
    perform public.scrivi_registro('fornmat', null, null, f || ': fornisce ' || new.mat || coalesce(' — ' || nullif(m,''), ''));
    return new;
  end if;
  select nome into f from public.fornitori where id = old.forn;
  if f is not null and exists (select 1 from public.materiali where cod = old.mat) then
    perform public.scrivi_registro('fornmat', null, null, f || ': non fornisce più ' || old.mat);
  end if;
  return old;
end $$;
drop trigger if exists forn_mat_trg on public.fornitore_materiali;
create trigger forn_mat_trg before insert or delete on public.fornitore_materiali
  for each row execute function public.trg_forn_mat();

do $$ begin
  begin alter publication supabase_realtime add table public.fornitori; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.fornitore_materiali; exception when duplicate_object then null; end;
end $$;

-- ---------- fornitori degli articoli (un articolo può avere più fornitori, o nessuno) ----------
create table if not exists public.fornitore_articoli (
  forn bigint not null references public.fornitori(id) on delete cascade,
  art text not null references public.articoli(id) on update cascade on delete cascade,
  creato_il timestamptz not null default now(), creato_chi text,
  primary key (forn, art)
);
alter table public.fornitore_articoli enable row level security;
drop policy if exists fa_sel on public.fornitore_articoli;
drop policy if exists fa_ins on public.fornitore_articoli;
drop policy if exists fa_del on public.fornitore_articoli;
create policy fa_sel on public.fornitore_articoli for select using (public.is_staff());
create policy fa_ins on public.fornitore_articoli for insert with check (public.is_staff());
create policy fa_del on public.fornitore_articoli for delete using (public.is_staff());
revoke all on public.fornitore_articoli from anon;
revoke update, truncate, references, trigger on public.fornitore_articoli from authenticated;
grant select, insert, delete on public.fornitore_articoli to authenticated;

create or replace function public.trg_forn_art() returns trigger
language plpgsql security definer set search_path = public as $$
declare f text; a public.articoli;
begin
  if tg_op = 'INSERT' then
    new.creato_il := now(); new.creato_chi := public.mio_nome();
    select nome into f from public.fornitori where id = new.forn;
    select * into a from public.articoli where id = new.art;
    perform public.scrivi_registro('fornart', a.id, a.n, 'fornitore aggiunto: ' || f);
    return new;
  end if;
  select nome into f from public.fornitori where id = old.forn;
  select * into a from public.articoli where id = old.art;
  if f is not null and a.id is not null then
    perform public.scrivi_registro('fornart', a.id, a.n, 'fornitore tolto: ' || f);
  end if;
  return old;
end $$;
drop trigger if exists forn_art_trg on public.fornitore_articoli;
create trigger forn_art_trg before insert or delete on public.fornitore_articoli
  for each row execute function public.trg_forn_art();

do $$ begin
  begin alter publication supabase_realtime add table public.fornitore_articoli; exception when duplicate_object then null; end;
end $$;

-- ---------- l'amministratore imposta una password temporanea (le email di Supabase arrivano solo al team) ----------
create or replace function public.admin_set_password(p_uid uuid, p_pw text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare e text;
begin
  if public.mio_ruolo() <> 'admin' then raise exception 'Solo l''amministratore può reimpostare le password'; end if;
  if coalesce(length(p_pw),0) < 8 then raise exception 'La password deve avere almeno 8 caratteri'; end if;
  select email into e from auth.users where id = p_uid;
  if e is null then raise exception 'Utente non trovato'; end if;
  update auth.users set encrypted_password = extensions.crypt(p_pw, extensions.gen_salt('bf')),
    email_confirmed_at = coalesce(email_confirmed_at, now()), updated_at = now() where id = p_uid;
  perform public.scrivi_registro('password', null, null, 'password temporanea impostata per ' || e);
end $$;
revoke execute on function public.admin_set_password(uuid,text) from public, anon;
grant execute on function public.admin_set_password(uuid,text) to authenticated;


-- ---------- tipologie: l'amministratore le rinomina, le unisce o le elimina ----------
create or replace function public.op_tip_rinomina(p_old text, p_new text)
returns int language plpgsql security definer set search_path = public as $$
declare n int; esiste boolean;
begin
  if public.mio_ruolo() <> 'admin' then raise exception 'Solo l''amministratore può modificare le tipologie'; end if;
  p_new := nullif(regexp_replace(btrim(coalesce(p_new,'')), '\s+', ' ', 'g'), '');
  if p_new is null then raise exception 'Scrivi il nuovo nome'; end if;
  if p_old is null then raise exception 'Tipologia non indicata'; end if;
  if p_new = p_old then return 0; end if;
  select exists (select 1 from public.articoli where tip = p_new) into esiste;
  perform set_config('pdr.massivo', '1', true);
  update public.articoli set tip = p_new where tip = p_old;
  get diagnostics n = row_count;
  perform set_config('pdr.massivo', '0', true);
  perform public.scrivi_registro('tipologia', null, null,
    case when esiste then 'unita: ' || p_old || ' → ' || p_new else 'rinominata: ' || p_old || ' → ' || p_new end || ' (' || n || ' articoli)');
  return n;
end $$;
create or replace function public.op_tip_elimina(p_old text, p_dest text default null)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if public.mio_ruolo() <> 'admin' then raise exception 'Solo l''amministratore può eliminare le tipologie'; end if;
  if p_old is null then raise exception 'Tipologia non indicata'; end if;
  p_dest := nullif(btrim(coalesce(p_dest,'')), '');
  if p_dest = p_old then raise exception 'Scegli una tipologia diversa'; end if;
  perform set_config('pdr.massivo', '1', true);
  update public.articoli set tip = p_dest where tip = p_old;
  get diagnostics n = row_count;
  perform set_config('pdr.massivo', '0', true);
  perform public.scrivi_registro('tipologia', null, null, 'eliminata: ' || p_old || ' (' || n || ' articoli ' ||
    case when p_dest is null then 'ora senza tipologia' else 'spostati in ' || p_dest end || ')');
  return n;
end $$;
revoke execute on function public.op_tip_rinomina(text,text), public.op_tip_elimina(text,text) from public, anon;
grant execute on function public.op_tip_rinomina(text,text), public.op_tip_elimina(text,text) to authenticated;


-- ---------- gruppi delle zone: l'amministratore li rinomina, unisce, elimina e riordina ----------
create or replace function public.op_gruppo_rinomina(p_old text, p_new text, p_elimina boolean default false)
returns int language plpgsql security definer set search_path = public as $$
declare n int; esiste boolean;
begin
  if public.mio_ruolo() <> 'admin' then raise exception 'Solo l''amministratore può modificare i gruppi'; end if;
  p_new := nullif(regexp_replace(btrim(coalesce(p_new,'')), '\s+', ' ', 'g'), '');
  if p_old is null or p_new is null then raise exception 'Indica il gruppo'; end if;
  if p_new = p_old then
    if p_elimina then raise exception 'Scegli un gruppo diverso'; end if;
    return 0;
  end if;
  select exists (select 1 from public.zone where gruppo = p_new) into esiste;
  perform set_config('pdr.massivo', '1', true);
  -- le zone spostate in un gruppo esistente finiscono in fondo a quel gruppo
  if esiste then
    update public.zone z set gruppo = p_new,
      ord = (select max(ord) from public.zone where gruppo = p_new) + s.rn
    from (select cod, row_number() over (order by ord, nome) rn from public.zone where gruppo = p_old) s
    where z.cod = s.cod;
  else
    update public.zone set gruppo = p_new where gruppo = p_old;
  end if;
  get diagnostics n = row_count;
  perform set_config('pdr.massivo', '0', true);
  perform public.scrivi_registro('gruppo', null, null,
    case when p_elimina then 'eliminato: ' || p_old || ' (' || n || ' zone spostate in ' || p_new || ')'
         when esiste then 'unito: ' || p_old || ' → ' || p_new || ' (' || n || ' zone)'
         else 'rinominato: ' || p_old || ' → ' || p_new || ' (' || n || ' zone)' end);
  return n;
end $$;
create or replace function public.op_gruppi_ordina(p_gruppi text[])
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.mio_ruolo() <> 'admin' then raise exception 'Solo l''amministratore può riordinare i gruppi'; end if;
  perform set_config('pdr.massivo', '1', true);
  update public.zone z set ord = s.go * 1000 + s.rn
  from (select cod,
          coalesce(array_position(p_gruppi, gruppo), 999) go,
          row_number() over (partition by gruppo order by ord, nome) rn
        from public.zone) s
  where z.cod = s.cod;
  perform set_config('pdr.massivo', '0', true);
  perform public.scrivi_registro('gruppo', null, null, 'nuovo ordine: ' || array_to_string(p_gruppi, ', '));
end $$;
revoke execute on function public.op_gruppo_rinomina(text,text,boolean), public.op_gruppi_ordina(text[]) from public, anon;
grant execute on function public.op_gruppo_rinomina(text,text,boolean), public.op_gruppi_ordina(text[]) to authenticated;


-- ---------- email all'amministratore quando qualcuno si registra ----------
-- Si attiva da solo quando nel Vault c'è il segreto 'resend_api_key' (chiave di resend.com).
-- Facoltativi: 'notifica_a' (destinatario, altrimenti le email degli amministratori) e 'notifica_da' (mittente verificato).
do $$ begin create extension if not exists pg_net; exception when others then raise notice 'pg_net non disponibile'; end $$;
create or replace function public.avvisa_nuovo_utente() returns trigger
language plpgsql security definer set search_path = public as $$
declare k text; a text; da text; dest text[];
begin
  if new.ruolo <> 'attesa' or to_regclass('vault.decrypted_secrets') is null or to_regnamespace('net') is null then return new; end if;
  execute $q$select max(decrypted_secret) filter (where name = 'resend_api_key'),
                    max(decrypted_secret) filter (where name = 'notifica_a'),
                    max(decrypted_secret) filter (where name = 'notifica_da')
             from vault.decrypted_secrets$q$ into k, a, da;
  if coalesce(k,'') = '' then return new; end if;
  dest := case when coalesce(a,'') <> '' then string_to_array(replace(a,' ',''), ',')
               else array(select email from public.profili where ruolo = 'admin' and email is not null) end;
  if coalesce(array_length(dest,1),0) = 0 then return new; end if;
  execute $q$select net.http_post(url := 'https://api.resend.com/emails',
      headers := jsonb_build_object('Authorization', 'Bearer ' || $1, 'Content-Type', 'application/json'),
      body := $2)$q$
    using k, jsonb_build_object(
      'from', coalesce(nullif(da,''), 'Magazzino PDR <onboarding@resend.dev>'),
      'to', to_jsonb(dest),
      'subject', 'Magazzino PDR: nuovo utente da approvare — ' || coalesce(nullif(new.nome,''), new.email),
      'html', '<p>Si è registrato un nuovo utente sul Magazzino PDR:</p><p><b>' || coalesce(nullif(new.nome,''),'(senza nome)') ||
              '</b><br>' || coalesce(new.email,'') || '</p><p>Apri l''app, linguetta <b>Utenti</b>, e assegna il ruolo se la persona è autorizzata.</p>' ||
              '<p><a href="https://pietredirapolano.github.io/magazzino-pdr/">Apri il Magazzino PDR</a></p>');
  return new;
exception when others then
  raise warning 'avviso nuovo utente non inviato: %', sqlerrm;
  return new;
end $$;
drop trigger if exists profili_avviso_trg on public.profili;
create trigger profili_avviso_trg after insert on public.profili
  for each row execute function public.avvisa_nuovo_utente();


-- ---------- codifica: tabelle di riferimento (modificabili solo dall'amministratore) ----------
-- tipo: scelta, finitura, formato, modello, variante, disegno, posa, pezzo (bordure), spessore (sig = tipologia, nome = mm standard)
create table if not exists public.codifiche (
  tipo text not null check (tipo in ('scelta','finitura','formato','modello','variante','disegno','posa','pezzo','spessore')),
  sig text not null,
  nome text not null default '',
  descr text not null default '',
  ord int not null default 0,
  attiva boolean not null default true,
  mod_chi text, mod_il timestamptz,
  primary key (tipo, sig)
);
do $$ begin
  alter table public.codifiche drop constraint if exists codifiche_tipo_check;
  alter table public.codifiche add constraint codifiche_tipo_check check (tipo in ('scelta','finitura','formato','modello','variante','disegno','posa','pezzo','spessore'));
end $$;
alter table public.codifiche enable row level security;
grant select, insert, update, delete on public.codifiche to authenticated;   -- le policy limitano: lettura per tutti, modifiche solo admin
revoke all on public.codifiche from anon;
drop policy if exists cod_sel on public.codifiche;
drop policy if exists cod_ins on public.codifiche;
drop policy if exists cod_upd on public.codifiche;
drop policy if exists cod_del on public.codifiche;
create policy cod_sel on public.codifiche for select using (public.puo_vedere());
create policy cod_ins on public.codifiche for insert with check (public.mio_ruolo() = 'admin');
create policy cod_upd on public.codifiche for update using (public.mio_ruolo() = 'admin') with check (public.mio_ruolo() = 'admin');
create policy cod_del on public.codifiche for delete using (public.mio_ruolo() = 'admin');
create or replace function public.trg_codifiche() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.in_import() or auth.uid() is null then return coalesce(new, old); end if;
  if tg_op = 'DELETE' then
    perform public.scrivi_registro('codifica', null, null, 'eliminata: ' || old.tipo || ' ' || old.sig || coalesce(' — ' || nullif(old.nome,''), ''));
    return old;
  end if;
  new.mod_chi := public.mio_nome(); new.mod_il := now();
  if tg_op = 'INSERT' then
    perform public.scrivi_registro('codifica', null, null, 'nuova: ' || new.tipo || ' ' || new.sig || coalesce(' — ' || nullif(new.nome,''), ''));
  elsif (new.sig, new.nome, new.descr, new.attiva) is distinct from (old.sig, old.nome, old.descr, old.attiva) then
    perform public.scrivi_registro('codifica', null, null, new.tipo || ' ' || old.sig ||
      case when new.sig <> old.sig then ' → ' || new.sig else '' end ||
      case when new.nome <> old.nome then ': ' || old.nome || ' → ' || new.nome else '' end ||
      case when new.attiva <> old.attiva then case when new.attiva then ' (riattivata)' else ' (disattivata)' end else '' end);
  end if;
  return new;
end $$;
drop trigger if exists codifiche_trg on public.codifiche;
create trigger codifiche_trg before insert or update or delete on public.codifiche
  for each row execute function public.trg_codifiche();
do $$ begin
  alter publication supabase_realtime add table public.codifiche;
exception when others then null; end $$;
-- ---------- casse (zone che si spostano) e inventario per zona ----------
alter table public.zone add column if not exists tipo text not null default 'zona';
alter table public.zone add column if not exists dentro text references public.zone(cod) on update cascade on delete set null;
alter table public.zone add column if not exists pzconf jsonb not null default '{}'::jsonb;   -- pezzi per pacco ricordati per cassa {art: n}
do $$ begin
  alter table public.zone drop constraint if exists zone_tipo_check;
  alter table public.zone add constraint zone_tipo_check check (tipo in ('zona','cassa'));
end $$;
alter table public.articoli add column if not exists pz_conf numeric check (pz_conf is null or pz_conf > 0);   -- pezzi (o fogli) per scatola o pacco
grant update (pz_conf) on public.articoli to authenticated;
alter table public.articoli add column if not exists verifica text;   -- nota "da controllare" (staff)
grant update (verifica) on public.articoli to authenticated;

drop view if exists public.v_articoli;
create view public.v_articoli as
  select a.id, a.riga, a.n, a.cod, a.mat, a.um, a.fin, a.tip, a.sc, a.l, a.h, a.sp,
    case when public.is_staff() then a.g else '{}'::jsonb end as g,
    a.foto, a.foto_da, a.foto_chi, a.foto_il, a.creato_da, a.creato_chi, a.creato_il, a.mod_da, a.mod_chi, a.mod_il, a.agg, a.link,
    case when public.is_staff() then t.imp end as imp_tot,
    case when public.is_staff() then t.ord end as ord_tot,
    case when public.is_staff() then t.prossimo end as prossimo,
    public.r6(t.fis - t.imp) as disp,
    case when public.is_staff() then a.minimo end as minimo,
    a.cod_sito, a.scelta, a.formato, a.spess, a.finit, a.modello, a.variante,
    case when public.is_staff() then a.lotto end as lotto,
    case when public.is_staff() then a.rif_forn end as rif_forn,
    a.pz_conf,
    case when public.is_staff() then a.verifica end as verifica
  from public.articoli a
  cross join lateral (select
    (select coalesce(sum(value::numeric), 0) from jsonb_each_text(a.g)) as fis,
    coalesce((select sum(q) from public.impegnative i where i.art = a.id), 0) as imp,
    coalesce((select sum(q) from public.ordini o where o.art = a.id), 0) as ord,
    (select min(data_prevista) from public.ordini o where o.art = a.id) as prossimo) t
  where public.puo_vedere();
grant select on public.v_articoli to authenticated;
revoke select on public.v_articoli from anon;

create table if not exists public.conte (
  zona text primary key references public.zone(cod) on update cascade on delete cascade,
  stato text not null default 'aperta' check (stato in ('aperta','chiusa')),
  uid uuid, chi text, aperta_il timestamptz not null default now(),
  chiusa_il timestamptz, chiusa_chi text
);
create table if not exists public.conta_righe (
  id bigint generated always as identity primary key,
  zona text not null references public.conte(zona) on update cascade on delete cascade,
  pos text not null,               -- la zona stessa o una cassa
  art text not null references public.articoli(id) on update cascade on delete cascade,
  q numeric not null check (q >= 0),   -- nell'unità dell'articolo
  pz numeric, det jsonb not null default '{}'::jsonb,
  uid uuid, chi text, ts timestamptz not null default now()
);
create index if not exists conta_righe_zona on public.conta_righe(zona);
alter table public.conte enable row level security;
alter table public.conta_righe enable row level security;
drop policy if exists conte_sel on public.conte;
create policy conte_sel on public.conte for select using (public.is_staff());
drop policy if exists conta_righe_sel on public.conta_righe;
create policy conta_righe_sel on public.conta_righe for select using (public.is_staff());
revoke insert, update, delete on public.conte, public.conta_righe from authenticated, anon;
grant select on public.conte, public.conta_righe to authenticated;
do $$ begin
  begin alter publication supabase_realtime add table public.conte; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.conta_righe; exception when duplicate_object then null; end;
end $$;

-- la zona "madre" di una posizione: per una cassa è la zona dove si trova
create or replace function public.zona_di(p_pos text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select case when tipo = 'cassa' then coalesce(dentro, cod) else cod end from public.zone where cod = p_pos), p_pos)
$$;

-- giacenza di un articolo in una posizione: bloccata se la zona è in conta (tranne la chiusura della conta)
create or replace function public._setg(p_art text, p_pos text, p_val numeric) returns void
language plpgsql security definer set search_path = public as $$
declare z text;
begin
  if coalesce(current_setting('pdr.conta', true), '') <> '1' and to_regclass('public.conte') is not null then
    z := public.zona_di(p_pos);
    if exists (select 1 from public.conte where zona = z and stato = 'aperta') then
      raise exception 'La zona % è in conta (inventario): carichi e scarichi sono bloccati finché non viene chiusa', (select nome from public.zone where cod = z);
    end if;
  end if;
  update public.articoli set
    g = case when public.r6(p_val) = 0 then g - p_pos else jsonb_set(g, array[p_pos], to_jsonb(public.r6(p_val))) end,
    agg = now()
  where id = p_art;
  -- una cassa rimasta vuota esce dalla zona (l'etichetta si può riusare)
  if public.r6(p_val) = 0 and exists (select 1 from public.zone where cod = p_pos and tipo = 'cassa' and dentro is not null)
     and not exists (select 1 from public.articoli where g ? p_pos) then
    update public.zone set dentro = null where cod = p_pos;
  end if;
end $$;
revoke execute on function public._setg(text, text, numeric) from public, anon, authenticated;

-- registra una cassa (alla prima scansione) o la sposta in un'altra zona
create or replace function public.op_cassa(p_n text, p_zona text) returns text
language plpgsql security definer set search_path = public as $$
declare c text; z public.zone; old text;
begin
  if not public.is_staff() then raise exception 'Operazione non consentita al tuo ruolo'; end if;
  if p_n !~ '^[0-9]{1,6}$' then raise exception 'Numero di cassa non valido'; end if;
  c := 'C' || lpad(p_n, 4, '0');
  select * into z from public.zone where cod = p_zona;
  if not found or z.tipo <> 'zona' then raise exception 'Zona non valida'; end if;
  select dentro into old from public.zone where cod = c;
  if not found then
    insert into public.zone (cod, nome, gruppo, tipo, dentro) values (c, 'CASSA ' || lpad(p_n, 4, '0'), 'Casse', 'cassa', p_zona);
  elsif old is distinct from p_zona then
    if old is not null and exists (select 1 from public.conte where zona = old and stato = 'aperta') and exists (select 1 from public.articoli where g ? c) then
      raise exception 'La cassa è in una zona in conta (%): finisci prima quella conta', old;
    end if;
    perform set_config('pdr.massivo', '1', true);
    update public.zone set dentro = p_zona where cod = c;
    perform public.scrivi_registro('cassa', null, 'CASSA ' || lpad(p_n, 4, '0'), coalesce(old, '—') || ' → ' || p_zona);
  end if;
  return c;
end $$;

-- pezzi per pacco ricordati per una cassa
create or replace function public.op_cassa_pz(p_cassa text, p_art text, p_n numeric) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Operazione non consentita al tuo ruolo'; end if;
  perform set_config('pdr.massivo', '1', true);
  update public.zone set pzconf = case when p_n is null then pzconf - p_art else jsonb_set(pzconf, array[p_art], to_jsonb(p_n)) end
  where cod = p_cassa and tipo = 'cassa';
end $$;

create or replace function public.op_conta_apri(p_zona text) returns void
language plpgsql security definer set search_path = public as $$
declare z public.zone; c public.conte;
begin
  if not public.is_staff() then raise exception 'Operazione non consentita al tuo ruolo'; end if;
  select * into z from public.zone where cod = p_zona;
  if not found or z.tipo <> 'zona' then raise exception 'Zona non valida'; end if;
  select * into c from public.conte where zona = p_zona for update;
  if found and c.stato = 'aperta' then return; end if;
  delete from public.conta_righe where zona = p_zona;
  insert into public.conte (zona, stato, uid, chi, aperta_il) values (p_zona, 'aperta', auth.uid(), public.mio_nome(), now())
  on conflict (zona) do update set stato = 'aperta', uid = auth.uid(), chi = public.mio_nome(), aperta_il = now(), chiusa_il = null, chiusa_chi = null;
  perform public.scrivi_registro('conta', null, z.nome, 'conta iniziata');
end $$;

create or replace function public.op_conta_riga(p_zona text, p_pos text, p_art text, p_q numeric, p_pz numeric default null, p_det jsonb default '{}'::jsonb)
returns bigint language plpgsql security definer set search_path = public as $$
declare id_ bigint;
begin
  if not public.is_staff() then raise exception 'Operazione non consentita al tuo ruolo'; end if;
  if not exists (select 1 from public.conte where zona = p_zona and stato = 'aperta') then raise exception 'La zona non è in conta'; end if;
  if p_pos <> p_zona and not exists (select 1 from public.zone where cod = p_pos and tipo = 'cassa' and dentro = p_zona) then raise exception 'La cassa non è in questa zona'; end if;
  if p_q is null or p_q < 0 then raise exception 'Quantità non valida'; end if;
  insert into public.conta_righe (zona, pos, art, q, pz, det, uid, chi) values (p_zona, p_pos, p_art, public.r6(p_q), p_pz, coalesce(p_det,'{}'::jsonb), auth.uid(), public.mio_nome())
  returning id into id_;
  return id_;
end $$;

create or replace function public.op_conta_togli(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Operazione non consentita al tuo ruolo'; end if;
  delete from public.conta_righe r using public.conte c where r.id = p_id and c.zona = r.zona and c.stato = 'aperta';
end $$;

-- chiusura: le quantità contate diventano le giacenze; quello che non è stato contato va a zero
create or replace function public.op_conta_chiudi(p_zona text) returns int
language plpgsql security definer set search_path = public as $$
declare c public.conte; r record; a public.articoli; n int := 0; cur numeric; nv numeric;
begin
  if not public.is_staff() then raise exception 'Operazione non consentita al tuo ruolo'; end if;
  select * into c from public.conte where zona = p_zona for update;
  if not found or c.stato <> 'aperta' then raise exception 'La zona non è in conta'; end if;
  perform set_config('pdr.conta', '1', true);
  for r in
    with posz as (select p_zona as pos union select cod from public.zone where tipo = 'cassa' and dentro = p_zona),
    att as (select ar.id as art, k as pos from public.articoli ar, jsonb_object_keys(ar.g) k where k in (select pos from posz)),
    cnt as (select art, pos, sum(q) as q from public.conta_righe where zona = p_zona group by art, pos)
    select coalesce(att.art, cnt.art) as art, coalesce(att.pos, cnt.pos) as pos, coalesce(cnt.q, 0) as q
    from att full join cnt on att.art = cnt.art and att.pos = cnt.pos
  loop
    select * into a from public.articoli where id = r.art for update;
    cur := coalesce((a.g ->> r.pos)::numeric, 0); nv := public.r6(r.q);
    if public.r6(cur) <> nv then
      perform public._setg(a.id, r.pos, nv);
      perform public._mov('conta', a, nv, r.pos, cur, nv, null, null, null, 'Inventario zona ' || p_zona);
      n := n + 1;
    end if;
  end loop;
  update public.conte set stato = 'chiusa', chiusa_il = now(), chiusa_chi = public.mio_nome() where zona = p_zona;
  perform public.scrivi_registro('conta', null, (select nome from public.zone where cod = p_zona), 'conta chiusa: ' || n || ' giacenze cambiate');
  return n;
end $$;

-- annulla una conta aperta senza toccare le giacenze (sblocca la zona)
create or replace function public.op_conta_annulla(p_zona text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Operazione non consentita al tuo ruolo'; end if;
  delete from public.conta_righe where zona = p_zona;
  delete from public.conte where zona = p_zona and stato = 'aperta';
  perform public.scrivi_registro('conta', null, (select nome from public.zone where cod = p_zona), 'conta annullata');
end $$;

-- nota "da controllare" sull'articolo (solo staff)
alter table public.articoli add column if not exists verifica text;
grant update (verifica) on public.articoli to authenticated;

-- ===== Sito WooCommerce: catalogo, abbinamento e prezzi (dic 2026) =====
-- tabelle sito_prodotti (wc_id pk, padre, tipo, sku, nome, link, img, categorie, attributi, prezzo, prezzo_pieno, prezzo_saldo, disponibile, stock, agg)
-- articoli.wc_id ; sito_richieste (code pg_net)
-- funzioni _sito_upsert(jsonb), sito_aggiorna(avvia boolean) [solo admin, legge la Store API pubblica]
-- v_articoli: + wc_id, prezzo_shop, prezzo_shop_scontato, prezzo_riv = round(prezzo_pieno/1.22*0.70,2)
-- (definizioni complete nella migrazione Supabase "sito_prezzi")

-- ===== Ruoli progettista e cliente (dic 2026) — migrazione "ruoli_progettista_cliente" =====
-- profili.ruolo + 'progettista','cliente'; profili.richiesta (tipo scelto alla registrazione)
-- nuovo_utente(): tipo=cliente -> ruolo cliente subito; altri -> attesa con richiesta
-- profili_sel: pdr vede attesa/cliente/progettista; set_ruolo: pdr assegna solo attesa/cliente/progettista
-- v_articoli: prezzo_riv solo admin/pdr/agente/rivenditore; prezzo_prog = least(shop*0.9, scontato) solo admin/pdr/agente/progettista

-- ===== Prezzo manuale (dic 2026) — migrazione "prezzo_manuale" =====
-- articoli.prezzo_man (prezzo shop IVA inclusa inserito dall'amministratore, trigger prezzo_man_admin)
-- v_articoli: prezzo_shop = coalesce(prezzo sito, prezzo_man); solo_negozio = nessun prezzo sul sito ma prezzo manuale

-- ===== Prezzo listino (dic 2026) — migrazione "prezzo_listino" =====
-- prezzo_listino(shop, tip) = shop / 0.85 / 1.22 (IVA esclusa); lavabi, lavelli e piatti doccia arrotondati a 10 €
-- v_articoli + prezzo_listino
-- sito_aggiorna: 'delete from public.sito_richieste where true' (Supabase blocca DELETE senza WHERE dalle API)
-- sito_img_media: sito_prodotti.img_m (immagine media dal srcset), v_articoli.foto_m per il PDF del listino
-- collega_sito: trigger su articoli (link/cod_sito) che imposta wc_id cercando lo SKU o il link in sito_prodotti

-- ===== Sconti rivenditori (dic 2026) — migrazione "sconti_rivenditori" =====
-- profili.sc1, sc2, sc3: sconti a cascata concordati (%), impostati dall'amministratore con set_sconti(uid, p1, p2, p3)
-- mio_coeff_riv(): (1-sc1)(1-sc2)(1-sc3) del rivenditore collegato, null se senza sconti
-- rivenditori_sconti(): elenco rivenditori con sconti per admin, pdr, agente (l'app calcola il prezzo del rivenditore scelto)
-- v_articoli.prezzo_riv = round(prezzo_listino × mio_coeff_riv(), 2): valorizzato solo per il ruolo rivenditore con sconti

-- ===== Registrazione con azienda e partita IVA (dic 2026) — migrazione "registrazione_azienda_piva" =====
-- profili.azienda, profili.piva; nuovo_utente() li legge dai metadati della registrazione; nuova richiesta 'impresa'
-- l'app li chiede (obbligatori, P.IVA controllata) a progettisti, imprese e rivenditori e li mostra nella pagina Utenti

-- ===== Ruolo impresa (dic 2026) — migrazione "ruolo_impresa" =====
-- profili.ruolo + 'impresa' (assegnato da admin o pdr, come progettista); profili_sel: pdr vede anche impresa
-- v_articoli.prezzo_imp = round(prezzo_listino × 0,75, 2) senza IVA, visibile ad admin, pdr, agente, impresa

-- ===== Prezzi visibili per ruolo (dic 2026) — migrazione "prezzi_visibili_per_ruolo" =====
-- agente: listino, shop, rivenditore (sceglie il rivenditore nell'app) · rivenditore: listino, shop, il suo
-- impresa: listino, shop, impresa · progettista: shop, progettista (niente listino) · cliente: listino, shop
-- v_articoli: prezzo_prog solo admin/pdr/progettista; prezzo_imp solo admin/pdr/impresa; prezzo_listino null per progettista

-- ===== Prezzi del portale (dic 2026) — migrazione "prezzi_portale_listino_shop" =====
-- articoli.listino (listino IVA esclusa deciso da PDR) e articoli.shop (prezzo shop IVA inclusa del portale), solo amministratore
-- v_articoli: pieno = coalesce(shop portale, prezzo sito, prezzo manuale); prezzo_listino = coalesce(listino, ricavato dallo shop)
-- v_articoli + prezzo_sito, listino_man, shop_man (solo staff); l'app segnala «prezzo da aggiornare sul sito» quando shop ≠ sito
-- trigger prezzi_registro: ogni cambio di listino/shop/prezzo manuale finisce nel registro
-- 10/12/2026: caricati listino per 199 articoli e shop per 58 dal file «Prezzi definitivi per il sito»
-- 10/12/2026: importati 22 accessori dal sito (catalogo accessori-da-bagno), nuova tipologia «Complementi e set da bagno» (categoria Accessori)

-- ===== Agente di riferimento e contatti (dic 2026) — migrazione "agente_riferimento_contatti" =====
-- profili.agente (uuid -> profili), profili.telefono
-- set_agente(uid, agente) solo admin; set_contatto(uid, nome, azienda, telefono) se stessi o admin
-- mio_agente(): agente del cliente collegato; miei_clienti(): clienti dell'agente
-- rivenditori_sconti(): l'agente vede solo i rivenditori a lui assegnati
-- contatto_email: profili.email_ct (email di contatto, se diversa da quella di accesso); set_contatto(..., p_email)

-- ===== Colli fase 1 (dic 2026) — migrazione "colli_fase1" =====
-- zone.tipo: zona | cassa | pallet | legaccio | pacco | scatola (codice C####, etichetta "COLLO")
-- zone.dentro può puntare a un altro collo (colli annidati); zona_di() risale fino alla zona
-- op_collo(n, tipo, dove): registra/sposta/cambia tipo, impedisce i cicli; op_cassa = wrapper
-- articoli.imb (imballi standard [{tipo,q,u:'pz'|'um'}]) e articoli.comp (pacco composto [[n,l,h],...]); in v_articoli
-- op_conta_riga/op_conta_chiudi: posizioni della zona = tutti i colli con zona_di = zona

-- ===== Colli fase 2 (dic 2026) — migrazione "colli_fase2" =====
-- zone.sped (riferimento spedizione), impegnative.collo
-- op_arrivo_colli(ordine, zona, righe[{n,tipo,q}], sfusi): crea i colli e carica l'arrivo
-- op_sposta(art, da, a, q, nota); op_prepara(imp, da, n, tipo, rif): sposta l'impegnativa in un collo di spedizione
-- op_spedisci(rif): evade le impegnative dei colli della spedizione; op_collo_sped(cod, rif)

-- ===== Privacy e consensi (dic 2026) — migrazione "privacy_consensi" =====
-- profili.privacy_il/privacy_ver (informativa del sito pietredirapolano.com letta), profili.marketing/marketing_il (email promozionali, facoltativo)
-- tabella consensi: registro di ogni scelta (uid, email, tipo privacy|marketing, valore, versione, fonte, data); leggibile dall'utente e dall'admin
-- nuovo_utente(): registra privacy e marketing dalla registrazione; set_privacy(ver, marketing, fonte): conferma/modifica da «Privacy» nell'app

-- ===== Varianti dei materiali (11/12/2026) — migrazione "materiali_varianti" =====
-- materiali_varianti(mat, sig, nome, note, foto, forn…): scelta/cava/lotto; la sigla è articoli.scelta e nel codice dopo il materiale
-- RLS: lettura puo_vedere(); nuove ed eliminazione solo admin; staff modifica nome/note/foto/fornitore; sigla solo con variante_rinomina() (admin, aggiorna scelta e codice degli articoli)
-- i 7 materiali "figli" (PDR067PR, PDR067ST, PDR067LM, PDR067II, PDR068II, PDR040 II, PDR078MX) sono diventati varianti e sono stati tolti da materiali
-- varianti: note e fornitore solo ad admin e utente PDR (vista v_materiali_varianti, migrazione varianti_note_fornitore_staff)

-- ===== Flag del listino (11/12/2026) — migrazioni "listino_flag_articoli" e "v_articoli_flag_listino" =====
-- articoli.in_listino (default true): l'articolo compare nel listino; partenza: false per gli articoli con scelta (II, PR, LM, KO, DZ, LMM, MX, ST)
-- articoli.su_richiesta (default false): nel listino il prezzo è nascosto e compare «su richiesta»
-- solo l'amministratore li cambia (trigger prezzo_man_admin); un nuovo articolo con scelta creato da un utente PDR nasce fuori dal listino
-- prezzi_registro registra anche «messo/tolto dal listino» e «prezzo su richiesta/visibile»; v_articoli + in_listino, su_richiesta
-- caselle del listino pavimenti: prezzo = in listino con prezzo; «su richiesta» = in listino senza prezzo o con su_richiesta; ND = nessun articolo in listino
-- listino_flag_grant_update: grant update (in_listino, su_richiesta) agli utenti (la tabella ha permessi per colonna: senza grant il salvataggio dava «permission denied»)

-- ===== Articoli da completare (11/12/2026) — migrazione "articoli_da_completare" =====
-- articoli.da_completare: visibile solo ad admin e pdr (policy art_sel e filtro in v_articoli), mai nel listino
-- lo staff lo mette, solo l'amministratore lo toglie (trigger da_completare_admin); registrato in prezzi_registro
-- op_impegna: l'agente non può impegnare un articolo da completare
-- partenza: 33 articoli senza codice o senza materiale
-- da_completare_auto: _art_completo(a) = codice, tipologia, materiale, l, h compilati; trigger zz_da_completare_auto toglie il flag
--   quando una modifica porta l'articolo da incompleto a completo (un articolo completo segnato a mano resta segnato)

-- ===== Famiglia dei materiali (11/12/2026) — migrazione "materiali_famiglia" =====
-- materiali.famiglia: travertino | ceppo | marmo | pietra | miscela (impostata dai nomi; PDR074, PDR305, PDR-YW = travertino)
-- listino e PDF: dentro ogni tipologia l'ordine è travertini, ceppo, marmi, pietre, miscele, poi il resto; si cambia nella scheda materiale

-- ===== Prezzo suggerito (dic 2026) — migrazione "prezzo_suggerito" =====
-- articoli_sugg(art, prezzo, mod_chi, mod_il): tabella a parte, RLS solo staff (lettura e scrittura)
-- v_articoli.prezzo_sugg: valorizzato per admin, pdr, agente, rivenditore; mai progettista, impresa, cliente (migrazione "prezzo_suggerito_si_rivenditore")
-- l'app lo mostra solo per pavimenti e rivestimenti e solo se compilato

-- ===== Registro accessi (dic 2026) — migrazione "registro_accessi" =====
-- accessi(uid, ruolo, quando, disp): RLS lettura solo admin; scrittura solo tramite segna_accesso() (max 1 ogni 30 min, si tengono 13 mesi)
-- riepilogo_accessi(): per l'amministratore ultimo login, ultimo accesso e accessi in 30 giorni per ogni utente

-- ===== Visibile per (15/12/2026) — migrazione "visibile_per_ruolo" =====
-- articoli.vis e materiali.vis (text[], default tutti: agente, rivenditore, progettista, impresa, cliente; vuoto = solo uso interno)
-- admin e pdr vedono sempre tutto; per gli altri ruoli un articolo è visibile se: non da completare, il ruolo è in articoli.vis e nel vis del suo materiale
-- vede_mat(mat), vede_art(vis, mat, da_completare): usate da art_sel, mat_sel, mv_sel, v_articoli, v_materiali_varianti, op_impegna
-- trigger a_vis_admin: ordina i ruoli; l'utente PDR può solo togliere ruoli (aggiungerli spetta all'amministratore); vis_registro scrive nel registro
-- set_visibilita(ids, vis): visibilità in blocco, solo amministratore (Inventario → Visibilità in blocco), una riga nel registro
-- v_articoli.vis valorizzato solo per lo staff
