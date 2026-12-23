import os, html, json, re

SITE = "https://steconsult.it"

import glob
MESI=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"]
def load():
    out=[]
    for f in sorted(glob.glob("content/posts/*.md")):
        t=open(f,encoding="utf-8").read()
        _,fm,body=t.split("---",2)
        meta={}
        for line in fm.strip().split("\n"):
            k,v=line.split(":",1);meta[k.strip()]=v.strip()
        meta["body"]=body.strip()
        y,m,d=meta["date"].split("-");meta["date_it"]=f"{int(d)} {MESI[int(m)-1]} {y}"
        out.append(meta)
    out.sort(key=lambda p:(p["date"],p["slug"]),reverse=True)
    return out
posts=load()

FONT = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&display=swap" rel="stylesheet">'

CSS = """
:root{color-scheme:light dark;--bg:light-dark(#ffffff,#121a1e);--ink:light-dark(#141b1f,#eef2f3);--mute:light-dark(#5c676d,#a3afb4);--soft:light-dark(#f2f4f5,#1a2429);--rule:light-dark(#c9d0d3,#33424a);--dark:#1f2c33;--dark2:#142026;--lime:#d3f36b;--lime2:light-dark(#5d7a00,#d3f36b)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:18px/1.65 "Inter Tight",Inter,system-ui,sans-serif;overflow-x:clip}
a{color:inherit}
header{position:sticky;top:0;z-index:10;background:color-mix(in srgb,var(--bg) 94%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--rule)}
header .in{display:flex;align-items:center;gap:22px;min-height:66px;padding-inline:max(5vw,16px)}
.logo{font-size:22px;letter-spacing:-.03em;text-decoration:none;margin-right:auto;font-weight:500}
.logo b{font-weight:700}.logo i{display:inline-block;width:8px;height:8px;background:#7dbb00;margin-left:2px}.lsc{font-size:.68em;font-weight:500;color:#777;margin-left:8px;letter-spacing:0}@media(max-width:420px){.lsc{display:none}}
nav{display:flex;gap:20px;font-size:15px;font-weight:500}nav a{text-decoration:none;color:var(--mute)}nav a:hover{color:var(--ink)}
.talk{border:1px solid var(--rule);padding:9px 14px;font-size:15px;font-weight:500;text-decoration:none}
@media(max-width:700px){nav{display:none}}
.hero{background:radial-gradient(120% 90% at 80% 20%,#2f4149,var(--dark) 55%,var(--dark2));color:#fff;padding:clamp(48px,7vw,96px) max(5vw,16px)}
.hero .w{max-width:820px;margin:0 auto}
.crumb{font-size:14px;color:#c4ced2;margin-bottom:18px}.crumb a{color:#c4ced2}
.cat{display:inline-block;font-size:13px;font-weight:600;color:#141b1f;background:var(--lime);padding:5px 10px;margin-bottom:18px}
h1{font-size:clamp(34px,5vw,56px);line-height:1.06;letter-spacing:-.025em;font-weight:500;margin:0 0 18px}
.hero p{color:#d6dde0;font-size:clamp(18px,1.7vw,21px);margin:0}
.meta{font-size:14px;color:#9fb0b7;margin-top:22px}
article{max-width:740px;margin:0 auto;padding:clamp(40px,6vw,72px) max(5vw,16px)}
article h2{font-size:clamp(26px,3vw,34px);line-height:1.15;letter-spacing:-.02em;font-weight:500;margin:1.8em 0 .5em}
article p,article li{max-width:68ch}
article ul,article ol{padding-left:22px}article li{margin:6px 0}
article strong{font-weight:600}
.cta{max-width:740px;margin:0 auto clamp(40px,6vw,72px);padding:0 max(5vw,16px)}
.cta div{background:var(--dark);color:#fff;padding:clamp(24px,4vw,40px)}
.cta h2{font-size:clamp(24px,3vw,32px);font-weight:500;letter-spacing:-.02em;margin:0 0 10px;line-height:1.15}
.cta p{color:#c4ced2;margin:0 0 20px}
.btn{display:inline-flex;align-items:center;gap:12px;min-height:50px;padding:0 22px;font:600 16px "Inter Tight",sans-serif;text-decoration:none;background:var(--lime);color:#141b1f}
.btn::after{content:"↗"}
.more{background:var(--soft);padding:clamp(40px,6vw,72px) max(5vw,16px)}
.more .in{max-width:1100px;margin:0 auto}
.more h2{font-size:clamp(24px,3vw,32px);font-weight:500;letter-spacing:-.02em;margin:0 0 24px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:14px}
.grid a{display:flex;flex-direction:column;background:var(--bg);padding:24px;text-decoration:none;border-top:3px solid var(--lime2)}
.grid a:hover h3{text-decoration:underline}
.grid .c{font-size:13px;font-weight:600;color:var(--mute);margin-bottom:8px}
.grid h3{font-size:21px;line-height:1.2;font-weight:500;letter-spacing:-.01em;margin:0 0 10px}
.grid p{font-size:15px;color:var(--mute);margin:0}
footer{padding:26px max(5vw,16px) 36px;font-size:14px;color:var(--mute);border-top:1px solid var(--rule)}
footer .in{max-width:1100px;margin:0 auto;display:flex;flex-wrap:wrap;gap:10px 28px;justify-content:space-between}
a:focus-visible,.btn:focus-visible{outline:3px solid var(--lime2);outline-offset:3px}
"""

def md(body):
    out=[];lines=body.strip().split("\n");i=0
    def inl(t):
        t=html.escape(t,quote=False)
        return re.sub(r"\*\*(.+?)\*\*",r"<strong>\1</strong>",t)
    while i<len(lines):
        l=lines[i]
        if not l.strip(): i+=1;continue
        if l.startswith("## "): out.append(f"<h2>{inl(l[3:])}</h2>");i+=1;continue
        if l.startswith("- "):
            items=[]
            while i<len(lines) and lines[i].startswith("- "): items.append(f"<li>{inl(lines[i][2:])}</li>");i+=1
            out.append("<ul>"+"".join(items)+"</ul>");continue
        if re.match(r"\d+\. ",l):
            items=[]
            while i<len(lines) and re.match(r"\d+\. ",lines[i]): items.append(f"<li>{inl(re.sub(r'^\d+\. ','',lines[i]))}</li>");i+=1
            out.append("<ol>"+"".join(items)+"</ol>");continue
        out.append(f"<p>{inl(l)}</p>");i+=1
    return "\n".join(out)

def words(p): return len(re.findall(r"\w+",p["intro"]+p["body"]))

def header(root):
    return f'''<header><div class="in"><a class="logo" href="{root}">Michele <b>Stefan</b><i></i><span class="lsc">– Steconsult</span></a>
<nav><a href="{root}#vendite">Vendite</a><a href="{root}#metodo">Metodo</a><a href="{root}#team">Team</a><a href="{root}blog/">Blog</a></nav>
<a class="talk" href="{root}#prenota">Prenota una call</a></div></header>'''

FOOT='''<footer><div class="in"><span><b style="color:var(--ink)">Steconsult</b> · Michele Stefan · Consulenza aziendale e immobiliare</span><span>Levico Terme (TN) · michele.stefan@steconsult.it · +39 347 962 8245</span></div></footer>'''

def card(p,root):
    return f'<a href="{root}blog/{p["slug"]}/"><div class="c">{html.escape(p["cat"])}</div><h3>{html.escape(p["title"])}</h3><p>{html.escape(p["desc"])}</p></a>'

os.makedirs("blog",exist_ok=True)
for p in posts:
    url=f'{SITE}/blog/{p["slug"]}/'
    mins=max(2,round(words(p)/200))
    ld={"@context":"https://schema.org","@type":"BlogPosting","headline":p["title"],"description":p["desc"],"datePublished":p["date"],"dateModified":p["date"],"inLanguage":"it-IT","mainEntityOfPage":url,"author":{"@type":"Person","name":"Michele Stefan","url":SITE+"/"},"publisher":{"@type":"Organization","name":"Steconsult","url":SITE+"/"}}
    crumbs={"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":SITE+"/"},{"@type":"ListItem","position":2,"name":"Blog","item":SITE+"/blog/"},{"@type":"ListItem","position":3,"name":p["title"],"item":url}]}
    others=[q for q in posts if q is not p][:3]
    page=f'''<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<title>{html.escape(p["title"])} | Michele Stefan – Steconsult</title>
<meta name="claude:search" content="Articolo del blog di una consulenza aziendale per PMI. Testo leggibile con titolo su fondo scuro color ardesia, accento verde lime, invito a prenotare una call e altri articoli correlati.">
<meta name="description" content="{html.escape(p["desc"])}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article"><meta property="og:title" content="{html.escape(p["title"])}"><meta property="og:description" content="{html.escape(p["desc"])}"><meta property="og:url" content="{url}"><meta property="og:locale" content="it_IT">
<script type="application/ld+json">{json.dumps(ld,ensure_ascii=False)}</script>
<script type="application/ld+json">{json.dumps(crumbs,ensure_ascii=False)}</script>
{FONT}
<style>{CSS}</style>
</head>
<body>
{header("../../")}
<section class="hero"><div class="w">
<div class="crumb"><a href="../../">Home</a> / <a href="../">Blog</a></div>
<span class="cat">{html.escape(p["cat"])}</span>
<h1>{html.escape(p["title"])}</h1>
<p>{html.escape(p["intro"])}</p>
<div class="meta">Michele Stefan · {p["date_it"]} · {mins} minuti di lettura</div>
</div></section>
<article>
{md(p["body"])}
</article>
<section class="cta"><div><h2>Vuoi capire da dove partire nella tua azienda?</h2><p>Una call di 30 minuti, gratuita e senza impegno: mi racconti la situazione e ti indico le prime aree su cui vale la pena intervenire.</p><a class="btn" href="../../#prenota">Prenota una call</a></div></section>
<section class="more"><div class="in"><h2>Altri articoli</h2><div class="grid">{"".join(card(q,"../../") for q in others)}</div></div></section>
{FOOT}
</body>
</html>'''
    os.makedirs(f'blog/{p["slug"]}',exist_ok=True)
    open(f'blog/{p["slug"]}/index.html','w').write(page)

# blog index
ldb={"@context":"https://schema.org","@type":"Blog","name":"Blog Steconsult","url":SITE+"/blog/","inLanguage":"it-IT","blogPost":[{"@type":"BlogPosting","headline":p["title"],"url":f'{SITE}/blog/{p["slug"]}/',"datePublished":p["date"]} for p in posts]}
idx=f'''<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<title>Blog | Steconsult – consulenza per PMI</title>
<meta name="claude:search" content="Elenco degli articoli del blog di una consulenza aziendale per PMI, su vendite, controllo di gestione, credito, mercato e due diligence. Schede su fondo chiaro con intestazione scura color ardesia e accento verde lime.">
<meta name="description" content="Articoli pratici per imprenditori di PMI: due diligence, vendite e reti commerciali, controllo di gestione, accesso al credito e analisi dei concorrenti.">
<link rel="canonical" href="{SITE}/blog/">
<meta property="og:type" content="website"><meta property="og:title" content="Blog Steconsult"><meta property="og:url" content="{SITE}/blog/"><meta property="og:locale" content="it_IT">
<script type="application/ld+json">{json.dumps(ldb,ensure_ascii=False)}</script>
{FONT}
<style>{CSS}</style>
</head>
<body>
{header("../")}
<section class="hero"><div class="w">
<div class="crumb"><a href="../">Home</a> / Blog</div>
<h1>Idee pratiche per chi guida una PMI</h1>
<p>Vendite, numeri, organizzazione, credito e mercato: articoli brevi, scritti per imprenditori e direttori che vogliono decidere meglio.</p>
</div></section>
<section class="more" style="background:var(--bg)"><div class="in"><div class="grid">{"".join(card(p,"../") for p in posts)}</div></div></section>
<section class="cta"><div><h2>Hai un tema da approfondire?</h2><p>Prenota una call di 30 minuti: partiamo dalla tua azienda.</p><a class="btn" href="../#prenota">Prenota una call</a></div></section>
{FOOT}
</body>
</html>'''
open("blog/index.html","w").write(idx)

urls=[SITE+"/",SITE+"/fondi/",SITE+"/check-up/",SITE+"/check-up/test/",SITE+"/check-up/gioco/",SITE+"/blog/"]+[f'{SITE}/blog/{p["slug"]}/' for p in posts]
open("sitemap.xml","w").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+"".join(f"  <url><loc>{u}</loc><lastmod>{posts[0]['date']}</lastmod></url>\n" for u in urls)+"</urlset>\n")
open("robots.txt","w").write(f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n")
# home teaser: latest 3
home=open("index.html",encoding="utf-8").read()
arr=json.dumps([[p["slug"],p["cat"],p["title"],p["desc"]] for p in posts[:3]],ensure_ascii=False)
home=re.sub(r"const posts=\[.*?\];\n",lambda m:"const posts="+arr+";\n",home,count=1,flags=re.S)
open("index.html","w",encoding="utf-8").write(home)
print([ (p["date"],p["slug"],words(p)) for p in posts])
