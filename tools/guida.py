"""Genera guida/guida.html dalle sigle in tools/codifiche.json (per i PDF: tools/guida_pdf.py)."""
import json,html,pathlib,re
B=pathlib.Path(__file__).resolve().parent
C=json.load(open(B/"codifiche.json"))
H={"spessore":("Tipologia","Standard (mm)","")}
def tab(t):
    h=H.get(t,("Sigla","Nome","Note"));rows=C[t];note=any(r[2] for r in rows)
    th=f"<tr><th>{h[0]}</th><th>{h[1]}</th>{'<th>'+h[2]+'</th>' if note and h[2] else ''}</tr>"
    tr="".join(f"<tr><td>{html.escape(a)}</td><td>{html.escape(b)}</td>{'<td>'+html.escape(c)+'</td>' if note and h[2] else ''}</tr>" for a,b,c in rows)
    return f'<table class="sigle" data-tipo="{t}"><thead>{th}</thead><tbody>{tr}</tbody></table>'
s=(B/"guida_src.html").read_text()
s=re.sub(r"\{\{sigle:(\w+)\}\}",lambda m:tab(m.group(1)),s)
(B.parent/"guida"/"guida.html").write_text(s)
print("ok",len(s))
