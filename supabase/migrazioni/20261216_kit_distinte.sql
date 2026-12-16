-- =====================================================================
--  Kit / distinte base (16/12/2026)
--  Un articolo "kit" (es. SH301-067) è composto da altri articoli
--  (piletta SH301 + copertura SH301-067-CO + supporto SH301-SU).
--  Il kit non ha giacenza propria: disponibile = minimo dei componenti.
--  Impegnativa sul kit = impegna i componenti; evasione/spedizione = scarica i componenti.
-- =====================================================================

create table if not exists public.distinte (
  kit  text not null references public.articoli(id) on delete cascade on update cascade,
  comp text not null references public.articoli(id) on delete restrict on update cascade,
  q    numeric not null check (q > 0),
  primary key (kit, comp),
  check (kit <> comp)
);
create index if not exists distinte_comp on public.distinte(comp);
alter table public.distinte enable row level security;
drop policy if exists dist_sel on public.distinte;
create policy dist_sel on public.distinte for select using (public.is_staff());
grant select on public.distinte to authenticated;

create or replace function public.is_kit(p_art text) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.distinte where kit = p_art) $$;

-- disponibile di un articolo: fisico − impegnative proprie − impegnative dei kit che lo contengono
create or replace function public._disp_art(p_art text) returns numeric
language sql stable security definer set search_path to 'public' as $$
  select coalesce((select sum(e.v::numeric) from public.articoli x, jsonb_each_text(x.g) e(k, v) where x.id = p_art), 0)
       - coalesce((select sum(i.q) from public.impegnative i where i.art = p_art), 0)
       - coalesce((select sum(i.q * d.q) from public.distinte d join public.impegnative i on i.art = d.kit where d.comp = p_art), 0) $$;
revoke execute on function public._disp_art(text) from public, anon;
grant execute on function public._disp_art(text) to authenticated;

-- ---------------------------------------------------------------------
-- Blocchi: un kit non ha giacenza, non si ordina e non si conta
-- ---------------------------------------------------------------------
create or replace function public._setg(p_art text, p_pos text, p_val numeric)
 returns void language plpgsql security definer set search_path to 'public' as $function$
declare z text;
begin
  if public.r6(p_val) <> 0 and exists (select 1 from public.distinte where kit = p_art) then
    raise exception 'È un kit: la giacenza si calcola dai componenti. Carica, scarica o conta i componenti';
  end if;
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
  -- un collo vuoto (senza merce e senza altri colli dentro) esce dalla zona
  if public.r6(p_val) = 0 and exists (select 1 from public.zone where cod = p_pos and tipo <> 'zona' and dentro is not null)
     and not exists (select 1 from public.articoli where g ? p_pos)
     and not exists (select 1 from public.zone where dentro = p_pos) then
    update public.zone set dentro = null where cod = p_pos;
  end if;
end $function$;

create or replace function public._kit_no_conta() returns trigger
language plpgsql as $$
begin
  if exists (select 1 from public.distinte where kit = new.art) then
    raise exception 'È un kit: in inventario si contano i componenti';
  end if;
  return new;
end $$;
drop trigger if exists kit_no_conta on public.conta_righe;
create trigger kit_no_conta before insert or update of art on public.conta_righe
  for each row execute function public._kit_no_conta();

create or replace function public.op_ordine(p_art text, p_fornitore text, p_rif text, p_q numeric, p_data date, p_nota text DEFAULT NULL::text, p_mag text DEFAULT NULL::text)
 RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
declare a public.articoli; nid bigint;
begin
  if p_mag is null or p_mag not in ('FI','TIVOLI') then raise exception 'Indica il magazzino di arrivo (Firenze o Tivoli)'; end if;
  if not public.is_staff() then raise exception 'Operazione non consentita al tuo ruolo'; end if;
  if public.is_kit(p_art) then raise exception 'È un kit: ordina ai fornitori i singoli componenti'; end if;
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
end $function$;

-- ---------------------------------------------------------------------
-- Prelievo dei componenti di un kit.
-- p_pref = posizione da usare per prima (facoltativa);
-- p_dest = null → scarico; altrimenti sposta nel collo p_dest.
-- Salta le merci già in colli preparati per altre spedizioni.
-- ---------------------------------------------------------------------
create or replace function public._kit_preleva(p_imp public.impegnative, p_pref text, p_dest text, p_rif text)
 returns void language plpgsql security definer set search_path to 'public' as $$
declare d record; a public.articoli; r record; need numeric; take numeric; kc text;
begin
  select coalesce(cod, n) into kc from public.articoli where id = p_imp.art;
  for d in select comp, q from public.distinte where kit = p_imp.art order by comp loop
    need := p_imp.q * d.q;
    select * into a from public.articoli where id = d.comp for update;
    for r in
      select e.k, e.v::numeric as v
      from jsonb_each_text(a.g) e(k, v) left join public.zone z on z.cod = e.k
      where e.v::numeric > 0 and e.k is distinct from p_dest
        and (e.k = p_pref or z.sped is null)
      order by (e.k = coalesce(p_pref, '')) desc, e.v::numeric desc
    loop
      exit when need <= 0.000001;
      take := least(need, r.v);
      if p_dest is null then
        perform public._setg(a.id, r.k, r.v - take);
        perform public._mov('scarico', a, take, r.k, r.v, public.r6(r.v - take), p_imp.venditore, p_imp.conferma, null, 'kit ' || kc);
      else
        perform public.op_sposta(a.id, r.k, p_dest, take, 'kit ' || kc || ' preparato per ' || coalesce(p_rif, ''));
      end if;
      need := need - take;
    end loop;
    if need > 0.000001 then
      raise exception 'Per il kit % mancano % % di % (%)', kc, public.r6(need), coalesce(a.um, 'PZ'), coalesce(a.cod, ''), a.n;
    end if;
  end loop;
end $$;
revoke execute on function public._kit_preleva(public.impegnative, text, text, text) from public, anon, authenticated;

create or replace function public.op_evadi_imp(p_id bigint, p_pos text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
declare i public.impegnative; a public.articoli; cur numeric;
begin
  if not public.is_staff() then raise exception 'Operazione non consentita al tuo ruolo'; end if;
  select * into i from public.impegnative where id = p_id for update;
  if not found then raise exception 'Impegnativa non trovata'; end if;
  select * into a from public.articoli where id = i.art for update;
  if public.is_kit(a.id) then
    perform public._kit_preleva(i, nullif(p_pos, ''), null, null);
    delete from public.impegnative where id = p_id;
    update public.articoli set agg = now() where id = a.id;
    perform public._mov('evasa', a, i.q, nullif(p_pos, ''), null, null, i.venditore, i.conferma, null, 'kit: scaricati i componenti');
    return;
  end if;
  cur := coalesce((a.g ->> p_pos)::numeric, 0);
  if i.q > cur + 0.000001 then raise exception 'In questa posizione ci sono solo % %', public.r6(cur), a.um; end if;
  perform public._setg(a.id, p_pos, cur - i.q);
  delete from public.impegnative where id = p_id;
  perform public._mov('evasa', a, i.q, p_pos, cur, public.r6(cur - i.q), i.venditore, i.conferma, null, null);
end $function$;

create or replace function public.op_prepara(p_imp bigint, p_da text, p_n text, p_tipo text, p_rif text DEFAULT NULL::text)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
declare i public.impegnative; c text; z text; rif text; kit boolean;
begin
  if not public.is_staff() then raise exception 'Operazione non consentita al tuo ruolo'; end if;
  select * into i from public.impegnative where id = p_imp for update;
  if not found then raise exception 'Impegnativa non trovata'; end if;
  kit := public.is_kit(i.art);
  c := 'C' || lpad(p_n, 4, '0');
  z := public.zona_di(nullif(p_da, ''));
  if z is null and kit then   -- zona dove si trova di più il primo componente
    select public.zona_di(e.k) into z
    from public.distinte d join public.articoli x on x.id = d.comp
    cross join lateral jsonb_each_text(x.g) e(k, v)
    left join public.zone zz on zz.cod = e.k
    where d.kit = i.art and zz.sped is null
    order by d.comp, e.v::numeric desc limit 1;
  end if;
  if exists (select 1 from public.zone where cod = c) then
    perform public.op_collo(p_n, null, null);
    if not exists (select 1 from public.zone where cod = c and dentro is not null) then perform public.op_collo(p_n, null, z); end if;
  else
    perform public.op_collo(p_n, coalesce(p_tipo,'cassa'), z);
  end if;
  rif := coalesce(nullif(trim(p_rif),''), nullif(trim(i.conferma),''), i.venditore);
  update public.zone set sped = coalesce(sped, rif) where cod = c;
  if kit then
    perform public._kit_preleva(i, nullif(p_da, ''), c, rif);
  else
    perform public.op_sposta(i.art, p_da, c, i.q, 'preparato per ' || rif);
  end if;
  update public.impegnative set collo = c where id = p_imp;
  return c;
end $function$;

-- ---------------------------------------------------------------------
-- Composizione del kit: solo amministratore
-- p_righe = [{"comp": "<id articolo>", "q": 1}, …]  ([] = non è più un kit)
-- ---------------------------------------------------------------------
create or replace function public.op_distinta(p_kit text, p_righe jsonb)
 returns void language plpgsql security definer set search_path to 'public' as $$
declare k public.articoli; r jsonb; c public.articoli; qv numeric; d text := '';
begin
  if public.mio_ruolo() <> 'admin' then raise exception 'Solo l''amministratore può modificare la composizione dei kit'; end if;
  select * into k from public.articoli where id = p_kit for update;
  if not found then raise exception 'Articolo non trovato'; end if;
  p_righe := coalesce(p_righe, '[]'::jsonb);
  if jsonb_typeof(p_righe) <> 'array' then raise exception 'Righe non valide'; end if;
  if jsonb_array_length(p_righe) > 0 then
    if exists (select 1 from public.distinte where comp = p_kit) then
      raise exception '% è componente di un altro kit: non può essere a sua volta un kit', coalesce(k.cod, k.n);
    end if;
    if k.g <> '{}'::jsonb then
      raise exception '% ha giacenze registrate: scaricale (o spostale sui componenti) prima di farne un kit', coalesce(k.cod, k.n);
    end if;
    if exists (select 1 from public.ordini where art = p_kit) then
      raise exception '% ha ordini ai fornitori aperti: annullali e ordina i componenti', coalesce(k.cod, k.n);
    end if;
  end if;
  delete from public.distinte where kit = p_kit;
  for r in select x from jsonb_array_elements(p_righe) x loop
    select * into c from public.articoli where id = r->>'comp';
    if not found then raise exception 'Componente non trovato: %', r->>'comp'; end if;
    if c.id = p_kit then raise exception 'Un kit non può contenere sé stesso'; end if;
    if exists (select 1 from public.distinte where kit = c.id) then raise exception '% è un kit: non può essere un componente', coalesce(c.cod, c.n); end if;
    qv := nullif(r->>'q', '')::numeric;
    if qv is null or qv <= 0 then raise exception 'Quantità non valida per %', coalesce(c.cod, c.n); end if;
    insert into public.distinte (kit, comp, q) values (p_kit, c.id, qv)
      on conflict (kit, comp) do update set q = public.distinte.q + excluded.q;
    d := d || coalesce(c.cod, c.n) || ' ×' || public.r6(qv)::text || ', ';
  end loop;
  update public.articoli set agg = now() where id = p_kit;
  perform public.scrivi_registro('kit', p_kit, k.n, case when d = '' then 'non è più un kit' else 'componenti: ' || rtrim(d, ', ') end);
end $$;
revoke execute on function public.op_distinta(text, jsonb) from public, anon;
grant execute on function public.op_distinta(text, jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- Vista articoli: disponibilità dei kit e impegni dei componenti
-- (stessa vista di prima + colonne kit, is_kit, imp_kit, nei_kit)
-- ---------------------------------------------------------------------
create or replace view public.v_articoli with (security_invoker = false) as
 SELECT a.id, a.riga, a.n, a.cod, a.mat, a.um, a.fin, a.tip, a.sc, a.l, a.h, a.sp,
    CASE WHEN is_staff() THEN a.g ELSE '{}'::jsonb END AS g,
    a.foto, a.foto_da, a.foto_chi, a.foto_il, a.creato_da, a.creato_chi, a.creato_il, a.mod_da, a.mod_chi, a.mod_il, a.agg, a.link,
    CASE WHEN is_staff() THEN t.imp + ik.impk ELSE NULL::numeric END AS imp_tot,
    CASE WHEN is_staff() THEN t.ord ELSE NULL::numeric END AS ord_tot,
    CASE WHEN is_staff() THEN t.prossimo ELSE NULL::date END AS prossimo,
    CASE WHEN k.righe IS NOT NULL THEN k.kd ELSE r6(t.fis - t.imp - ik.impk) END AS disp,
    CASE WHEN is_staff() THEN a.minimo ELSE NULL::numeric END AS minimo,
    a.cod_sito, a.scelta, a.formato, a.spess, a.finit, a.modello, a.variante,
    CASE WHEN is_staff() THEN a.lotto ELSE NULL::text END AS lotto,
    CASE WHEN is_staff() THEN a.rif_forn ELSE NULL::text END AS rif_forn,
    a.pz_conf,
    CASE WHEN is_staff() THEN a.verifica ELSE NULL::text END AS verifica,
    a.wc_id,
    CASE WHEN mio_ruolo() <> 'cliente'::text THEN pz.pieno ELSE NULL::numeric END AS prezzo_shop,
    CASE WHEN mio_ruolo() <> 'cliente'::text THEN s.prezzo_saldo ELSE NULL::numeric END AS prezzo_shop_scontato,
    round(COALESCE(a.listino, prezzo_listino(pz.pieno, a.tip)) * mio_coeff_riv(), 2) AS prezzo_riv,
    CASE WHEN mio_ruolo() = ANY (ARRAY['admin'::text, 'pdr'::text, 'progettista'::text]) THEN round(LEAST(pz.pieno * 0.90, COALESCE(s.prezzo_saldo, pz.pieno)), 2) ELSE NULL::numeric END AS prezzo_prog,
    s.prezzo_pieno IS NULL AND COALESCE(a.shop, a.prezzo_man) IS NOT NULL AS solo_negozio,
    CASE WHEN is_staff() THEN a.prezzo_man ELSE NULL::numeric END AS prezzo_man,
    CASE WHEN mio_ruolo() <> 'progettista'::text THEN COALESCE(a.listino, prezzo_listino(pz.pieno, a.tip)) ELSE NULL::numeric END AS prezzo_listino,
    CASE WHEN a.foto IS NOT NULL AND a.foto = s.img THEN s.img_m ELSE NULL::text END AS foto_m,
    CASE WHEN mio_ruolo() = ANY (ARRAY['admin'::text, 'pdr'::text, 'impresa'::text]) THEN round(COALESCE(a.listino, prezzo_listino(pz.pieno, a.tip)) * 0.75, 2) ELSE NULL::numeric END AS prezzo_imp,
    CASE WHEN is_staff() THEN s.prezzo_pieno ELSE NULL::numeric END AS prezzo_sito,
    CASE WHEN is_staff() THEN a.listino ELSE NULL::numeric END AS listino_man,
    CASE WHEN is_staff() THEN a.shop ELSE NULL::numeric END AS shop_man,
    a.imb, a.comp, a.in_listino, a.su_richiesta, a.da_completare,
    CASE WHEN mio_ruolo() = ANY (ARRAY['admin'::text, 'pdr'::text, 'agente'::text, 'rivenditore'::text]) THEN ps.prezzo ELSE NULL::numeric END AS prezzo_sugg,
    CASE WHEN is_staff() THEN a.vis ELSE NULL::text[] END AS vis,
    CASE WHEN is_staff() THEN k.righe ELSE NULL::jsonb END AS kit,
    k.righe IS NOT NULL AS is_kit,
    CASE WHEN is_staff() THEN ik.impk ELSE NULL::numeric END AS imp_kit,
    CASE WHEN is_staff() THEN ik.nei ELSE NULL::jsonb END AS nei_kit
   FROM articoli a
     LEFT JOIN articoli_sugg ps ON ps.art = a.id
     LEFT JOIN sito_prodotti s ON s.wc_id = a.wc_id
     CROSS JOIN LATERAL ( SELECT COALESCE(a.shop, s.prezzo_pieno, a.prezzo_man) AS pieno) pz
     CROSS JOIN LATERAL ( SELECT ( SELECT COALESCE(sum(e.value::numeric), 0::numeric) FROM jsonb_each_text(a.g) e(key, value)) AS fis,
            COALESCE(( SELECT sum(i.q) FROM impegnative i WHERE i.art = a.id), 0::numeric) AS imp,
            COALESCE(( SELECT sum(o.q) FROM ordini o WHERE o.art = a.id), 0::numeric) AS ord,
            ( SELECT min(o.data_prevista) FROM ordini o WHERE o.art = a.id) AS prossimo) t
     CROSS JOIN LATERAL ( SELECT COALESCE(sum(i.q * d.q), 0::numeric) AS impk,
            ( SELECT jsonb_agg(jsonb_build_object('id', d2.kit, 'cod', x.cod, 'n', x.n, 'q', d2.q) ORDER BY x.cod)
                FROM distinte d2 JOIN articoli x ON x.id = d2.kit WHERE d2.comp = a.id) AS nei
            FROM distinte d JOIN impegnative i ON i.art = d.kit WHERE d.comp = a.id) ik
     CROSS JOIN LATERAL ( SELECT jsonb_agg(jsonb_build_object('id', c.id, 'cod', c.cod, 'n', c.n, 'um', c.um, 'q', d.q, 'disp', c.dp) ORDER BY c.cod) AS righe,
            min(floor(c.dp / d.q)) AS kd
            FROM distinte d JOIN LATERAL ( SELECT x.id, x.cod, x.n, x.um, _disp_art(x.id) AS dp FROM articoli x WHERE x.id = d.comp) c ON true
            WHERE d.kit = a.id) k
  WHERE puo_vedere() AND vede_art(a.vis, a.mat, a.da_completare);
