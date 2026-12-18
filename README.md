# Sito Steconsult (steconsult.it)

- `index.html`: home page.
- `content/posts/*.md`: articoli del blog (frontmatter: slug, cat, title, desc, date, intro).
- `content/calendario.md`: calendario dei prossimi articoli.
- `python3 build.py`: rigenera `blog/`, `sitemap.xml`, `robots.txt` e gli ultimi 3 articoli in home.
- Il sito pubblicato è la cartella principale del repository (nessun comando di build su Netlify).
