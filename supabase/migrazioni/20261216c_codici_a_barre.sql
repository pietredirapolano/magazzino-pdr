-- Codici a barre (EAN dei fornitori o altri) associati agli articoli (16/12/2026).
-- Un articolo può avere più codici (es. EAN di fornitori diversi); un codice appartiene a un solo articolo.
-- La scansione di un codice a barre apre l'articolo, e in inventario lo conta come la sua etichetta QR.
alter table public.articoli add column if not exists ean text[] not null default '{}';
create index if not exists articoli_ean_idx on public.articoli using gin (ean);

create or replace function public._ean_art() returns trigger
language plpgsql security definer set search_path = public as $$
declare x text; altro record;
begin
  new.ean := coalesce(array(
    select v from (select distinct on (v) v, o
                     from (select upper(regexp_replace(e, '\s', '', 'g')) v, o from unnest(coalesce(new.ean,'{}')) with ordinality u(e, o)) t
                    where v <> '' order by v, o) d
     order by o), '{}');
  foreach x in array new.ean loop
    if x !~ '^[0-9A-Z.\-/]{4,40}$' then
      raise exception 'Codice a barre non valido: %', x;
    end if;
    select id, cod, n into altro from public.articoli where id <> new.id and ean @> array[x] limit 1;
    if found then
      raise exception 'Il codice a barre % è già associato a %', x, coalesce(altro.cod, altro.n);
    end if;
  end loop;
  return new;
end $$;
drop trigger if exists ean_art on public.articoli;
create trigger ean_art before insert or update of ean on public.articoli for each row execute function public._ean_art();

create or replace function public._ean_registro() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.ean is distinct from old.ean and not public.in_import() then
    perform public.scrivi_registro('scheda', new.id, new.n, 'codici a barre: ' ||
      coalesce(nullif(array_to_string(old.ean, ', '), ''), '—') || ' → ' || coalesce(nullif(array_to_string(new.ean, ', '), ''), '—'));
  end if;
  return new;
end $$;
drop trigger if exists ean_registro on public.articoli;
create trigger ean_registro after update of ean on public.articoli for each row execute function public._ean_registro();

-- la vista degli articoli espone i codici a barre a tutti i ruoli che vedono l'articolo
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
    CASE WHEN mio_ruolo() <> 'cliente'::text AND NOT pz.kit THEN s.prezzo_saldo ELSE NULL::numeric END AS prezzo_shop_scontato,
    round(pz.lis * mio_coeff_riv(), 2) AS prezzo_riv,
    CASE WHEN mio_ruolo() = ANY (ARRAY['admin'::text, 'pdr'::text, 'progettista'::text]) THEN round(LEAST(pz.pieno * 0.90, COALESCE(CASE WHEN pz.kit THEN NULL ELSE s.prezzo_saldo END, pz.pieno)), 2) ELSE NULL::numeric END AS prezzo_prog,
    NOT pz.kit AND s.prezzo_pieno IS NULL AND COALESCE(a.shop, a.prezzo_man) IS NOT NULL AS solo_negozio,
    CASE WHEN is_staff() AND NOT pz.kit THEN a.prezzo_man ELSE NULL::numeric END AS prezzo_man,
    CASE WHEN mio_ruolo() <> 'progettista'::text THEN pz.lis ELSE NULL::numeric END AS prezzo_listino,
    CASE WHEN a.foto IS NOT NULL AND a.foto = s.img THEN s.img_m ELSE NULL::text END AS foto_m,
    CASE WHEN mio_ruolo() = ANY (ARRAY['admin'::text, 'pdr'::text, 'impresa'::text]) THEN round(pz.lis * 0.75, 2) ELSE NULL::numeric END AS prezzo_imp,
    CASE WHEN is_staff() THEN s.prezzo_pieno ELSE NULL::numeric END AS prezzo_sito,
    CASE WHEN is_staff() THEN CASE WHEN pz.kit THEN pz.lis ELSE a.listino END ELSE NULL::numeric END AS listino_man,
    CASE WHEN is_staff() THEN CASE WHEN pz.kit THEN pz.pieno ELSE a.shop END ELSE NULL::numeric END AS shop_man,
    a.imb, a.comp, a.in_listino, a.su_richiesta, a.da_completare,
    CASE WHEN mio_ruolo() = ANY (ARRAY['admin'::text, 'pdr'::text, 'agente'::text, 'rivenditore'::text]) THEN ps.prezzo ELSE NULL::numeric END AS prezzo_sugg,
    CASE WHEN is_staff() THEN a.vis ELSE NULL::text[] END AS vis,
    CASE WHEN is_staff() THEN k.righe ELSE NULL::jsonb END AS kit,
    k.righe IS NOT NULL AS is_kit,
    CASE WHEN is_staff() THEN ik.impk ELSE NULL::numeric END AS imp_kit,
    CASE WHEN is_staff() THEN ik.nei ELSE NULL::jsonb END AS nei_kit,
    a.ean
   FROM articoli a
     LEFT JOIN articoli_sugg ps ON ps.art = a.id
     LEFT JOIN sito_prodotti s ON s.wc_id = a.wc_id
     CROSS JOIN LATERAL ( SELECT count(*) AS n,
            count(cp.pieno) AS np, sum(cp.pieno * d.q) AS kp,
            count(COALESCE(c.listino, prezzo_listino(cp.pieno, c.tip))) AS nl, sum(COALESCE(c.listino, prezzo_listino(cp.pieno, c.tip)) * d.q) AS kl
            FROM distinte d JOIN articoli c ON c.id = d.comp LEFT JOIN sito_prodotti cs ON cs.wc_id = c.wc_id
            CROSS JOIN LATERAL ( SELECT COALESCE(c.shop, cs.prezzo_pieno, c.prezzo_man) AS pieno) cp
            WHERE d.kit = a.id) kz
     CROSS JOIN LATERAL ( SELECT kz.n > 0 AS kit,
            CASE WHEN kz.n > 0 THEN CASE WHEN kz.np = kz.n THEN round(kz.kp, 2) END ELSE COALESCE(a.shop, s.prezzo_pieno, a.prezzo_man) END AS pieno,
            CASE WHEN kz.n > 0 THEN CASE WHEN kz.nl = kz.n THEN round(kz.kl, 2) END
                 ELSE COALESCE(a.listino, prezzo_listino(COALESCE(a.shop, s.prezzo_pieno, a.prezzo_man), a.tip)) END AS lis) pz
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
