-- Blocchi e lastre presso laboratori e aziende terze (19/12/2026). Solo uso interno: li vedono amministratore e utenti PDR.
-- Blocco: codice BL0001…, nessun materiale PDR (da un blocco escono più selezioni); misure in cm e tonnellate, m³ calcolati dall'app.
-- Lastra: codice LA0001…, misure e spessore in cm; il materiale PDR si assegna al taglio (o dopo). Collegata al blocco d'origine.
-- Laboratori: zone del gruppo «Laboratori esterni», escluse dall'inventario per zona.

create sequence if not exists public.pietre_bl_seq;
create sequence if not exists public.pietre_la_seq;

create table if not exists public.pietre (
  id          bigserial primary key,
  cod         text unique not null,
  tipo        text not null check (tipo in ('blocco','lastra')),
  zona        text references public.zone(cod) on update cascade on delete restrict,
  num_ext     text,                 -- numero del blocco o della lastra dato dalla cava o dal laboratorio
  famiglia    text,                 -- travertino, marmo, pietra, ceppo
  provenienza text,                 -- cava / provenienza
  descr       text,                 -- descrizione libera (colore, venatura…)
  l numeric check (l is null or l > 0),   -- cm
  h numeric check (h is null or h > 0),   -- cm
  p numeric check (p is null or p > 0),   -- cm: profondità del blocco o spessore della lastra
  ton         numeric check (ton is null or ton > 0),
  blocco      text references public.pietre(cod) on update cascade on delete set null,
  mat         text references public.materiali(cod) on update cascade on delete set null,
  finitura    text,
  riservato   text,                 -- per chi è tenuta da parte (cliente, commessa)
  stato       text not null default 'presente' check (stato in ('presente','tagliato','uscito')),
  uscita_il   timestamptz,
  uscita_nota text,
  foto        text[] not null default '{}',
  note        text,
  creato_il   timestamptz not null default now(),
  creato_da   uuid default auth.uid(),
  creato_chi  text,
  mod_il      timestamptz,
  mod_chi     text,
  constraint pietre_blocco_no_mat check (tipo = 'lastra' or (mat is null and blocco is null))
);
create index if not exists pietre_zona_idx on public.pietre(zona);
create index if not exists pietre_blocco_idx on public.pietre(blocco);

alter table public.pietre enable row level security;
drop policy if exists pietre_sel on public.pietre;
drop policy if exists pietre_ins on public.pietre;
drop policy if exists pietre_upd on public.pietre;
drop policy if exists pietre_del on public.pietre;
create policy pietre_sel on public.pietre for select using (public.is_staff());
create policy pietre_ins on public.pietre for insert with check (public.is_staff());
create policy pietre_upd on public.pietre for update using (public.is_staff()) with check (public.is_staff());
create policy pietre_del on public.pietre for delete using (public.mio_ruolo() = 'admin');
revoke all on public.pietre from anon;
grant select, insert, update, delete on public.pietre to authenticated;
grant usage on sequence public.pietre_id_seq, public.pietre_bl_seq, public.pietre_la_seq to authenticated;

-- codice automatico, chi e quando; il codice non si cambia
create or replace function public._pietre_bi() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.cod is null or btrim(new.cod) = '' then
      new.cod := case new.tipo when 'blocco' then 'BL' || lpad(nextval('pietre_bl_seq')::text, 4, '0')
                               else 'LA' || lpad(nextval('pietre_la_seq')::text, 4, '0') end;
    end if;
    new.creato_il := now(); new.creato_da := auth.uid(); new.creato_chi := public.mio_nome();
  else
    if new.cod <> old.cod and public.mio_ruolo() <> 'admin' then raise exception 'Solo l''amministratore cambia il codice'; end if;
    if new.tipo <> old.tipo then raise exception 'Il tipo (blocco o lastra) non si cambia'; end if;
    new.creato_il := old.creato_il; new.creato_da := old.creato_da; new.creato_chi := old.creato_chi;
    new.mod_il := now(); new.mod_chi := public.mio_nome();
    if new.stato <> old.stato then
      new.uscita_il := case when new.stato = 'presente' then null else now() end;
      if new.stato = 'presente' then new.uscita_nota := null; end if;
    end if;
  end if;
  if new.zona is not null and not exists (select 1 from zone where cod = new.zona and tipo = 'zona') then
    raise exception 'Zona non valida: %', new.zona;
  end if;
  return new;
end $$;
drop trigger if exists pietre_bi on public.pietre;
create trigger pietre_bi before insert or update on public.pietre for each row execute function public._pietre_bi();

-- registro delle modifiche
create or replace function public._pietre_reg() returns trigger
language plpgsql security definer set search_path = public as $$
declare t text; d text := '';
begin
  if tg_op = 'DELETE' then
    perform scrivi_registro('pietra', old.cod, old.cod, 'eliminato (' || old.tipo || ')'); return old;
  end if;
  t := case new.tipo when 'blocco' then 'Blocco ' else 'Lastra ' end || new.cod;
  if tg_op = 'INSERT' then
    d := 'registrato' || coalesce(' in ' || (select nome from zone where cod = new.zona), '') || coalesce(' dal blocco ' || new.blocco, '');
  else
    if new.zona is distinct from old.zona then d := d || 'spostato: ' || coalesce((select nome from zone where cod = old.zona), '—') || ' → ' || coalesce((select nome from zone where cod = new.zona), '—') || '; '; end if;
    if new.stato is distinct from old.stato then d := d || 'stato: ' || old.stato || ' → ' || new.stato || coalesce(' (' || new.uscita_nota || ')', '') || '; '; end if;
    if new.riservato is distinct from old.riservato then d := d || 'riservato: ' || coalesce(nullif(new.riservato, ''), '—') || '; '; end if;
    if new.mat is distinct from old.mat then d := d || 'materiale: ' || coalesce(old.mat, '—') || ' → ' || coalesce(new.mat, '—') || '; '; end if;
    if (new.l, new.h, new.p, new.ton) is distinct from (old.l, old.h, old.p, old.ton) then d := d || 'misure o peso modificati; '; end if;
    if new.foto is distinct from old.foto then d := d || 'foto: ' || coalesce(array_length(new.foto, 1), 0) || '; '; end if;
    if d = '' then d := 'scheda modificata'; else d := rtrim(d, '; '); end if;
  end if;
  perform scrivi_registro('pietra', new.cod, t, d);
  return new;
end $$;
drop trigger if exists pietre_reg on public.pietre;
create trigger pietre_reg after insert or update or delete on public.pietre for each row execute function public._pietre_reg();

-- taglio di un blocco: il blocco passa a «tagliato», le lastre nascono collegate al blocco (tutto o niente)
create or replace function public.op_taglio(p_blocco text, p_lastre jsonb, p_zona text default null)
returns text[] language plpgsql security invoker set search_path = public as $$
declare b public.pietre; x jsonb; c text; out_ text[] := '{}';
begin
  if not public.is_staff() then raise exception 'Non autorizzato'; end if;
  select * into b from pietre where cod = p_blocco for update;
  if not found or b.tipo <> 'blocco' then raise exception 'Blocco non trovato: %', p_blocco; end if;
  if b.stato <> 'presente' then raise exception 'Il blocco % è già %', p_blocco, b.stato; end if;
  if jsonb_typeof(p_lastre) <> 'array' or jsonb_array_length(p_lastre) = 0 then raise exception 'Indica almeno una lastra'; end if;
  if jsonb_array_length(p_lastre) > 500 then raise exception 'Troppe lastre in una volta (massimo 500)'; end if;
  for x in select * from jsonb_array_elements(p_lastre) loop
    insert into pietre (tipo, zona, num_ext, famiglia, provenienza, descr, l, h, p, mat, finitura, blocco, note)
    values ('lastra', coalesce(nullif(p_zona, ''), b.zona), nullif(btrim(x->>'num_ext'), ''), b.famiglia, b.provenienza,
            coalesce(nullif(btrim(x->>'descr'), ''), b.descr),
            nullif(x->>'l', '')::numeric, nullif(x->>'h', '')::numeric, nullif(x->>'p', '')::numeric,
            nullif(x->>'mat', ''), nullif(btrim(x->>'finitura'), ''), b.cod, nullif(btrim(x->>'note'), ''))
    returning cod into c;
    out_ := out_ || c;
  end loop;
  update pietre set stato = 'tagliato', uscita_nota = 'tagliato in ' || array_length(out_, 1) || ' lastre (' || out_[1] || case when array_length(out_, 1) > 1 then '–' || out_[array_length(out_, 1)] else '' end || ')'
   where cod = b.cod;
  return out_;
end $$;
revoke all on function public.op_taglio(text, jsonb, text) from public, anon;
grant execute on function public.op_taglio(text, jsonb, text) to authenticated;

-- nuovo laboratorio esterno (zona del gruppo «Laboratori esterni»): anche per gli utenti PDR
create or replace function public.op_laboratorio(p_nome text)
returns text language plpgsql security definer set search_path = public as $$
declare n text := regexp_replace(btrim(coalesce(p_nome, '')), '\s+', ' ', 'g'); c text; k int := 1; o int;
begin
  if not public.is_staff() then raise exception 'Non autorizzato'; end if;
  if n = '' then raise exception 'Scrivi il nome del laboratorio'; end if;
  if exists (select 1 from zone where upper(nome) = upper(n)) then raise exception 'Esiste già una zona chiamata %', n; end if;
  c := 'LAB_' || left(regexp_replace(translate(upper(n), 'ÀÁÈÉÌÍÒÓÙÚ', 'AAEEIIOOUU'), '[^A-Z0-9]+', '_', 'g'), 30);
  c := rtrim(c, '_');
  while exists (select 1 from zone where cod = c || case when k = 1 then '' else '_' || k end) loop k := k + 1; end loop;
  if k > 1 then c := c || '_' || k; end if;
  select coalesce(min(ord), 900) into o from zone where gruppo = 'Laboratori esterni';
  insert into zone (cod, nome, gruppo, ord, creato_da) values (c, n, 'Laboratori esterni', coalesce(o, 900), public.mio_nome());
  perform scrivi_registro('zona', c, n, 'laboratorio esterno');
  return c;
end $$;
revoke all on function public.op_laboratorio(text) from public, anon;
grant execute on function public.op_laboratorio(text) to authenticated;

-- aggiornamento in tempo reale
alter publication supabase_realtime add table public.pietre;
