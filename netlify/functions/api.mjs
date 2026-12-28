import crypto from "node:crypto";
import {
  SETUP_HASH, STATI, json, sha256, hashPassword, checkPassword, signSession, verifySession,
  getCookie, authStore, leadsStore, allLeads, saveLead, leadFromForm, PASSI, contaPasso, leggiPassi,
} from "../lib/crm.mjs";

const COOKIE = "stc_admin";
const cookie = (v, maxAge) =>
  `${COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

async function getAuth() {
  return (await authStore().get("admin", { type: "json" })) || null;
}

async function isLogged(req) {
  const a = await getAuth();
  return a && verifySession(a.secret, getCookie(req, COOKIE));
}

async function tooMany(ip) {
  const s = authStore();
  const r = (await s.get("fail/" + ip, { type: "json" })) || { n: 0, t: 0 };
  if (Date.now() - r.t > 15 * 60e3) return { s, r: { n: 0, t: Date.now() }, blocked: false };
  return { s, r, blocked: r.n >= 6 };
}

const EDITABILI = ["nome", "azienda", "email", "telefono", "ruolo", "citta", "messaggio", "stato", "valore", "prossima", "prossimaNota", "tag"];

export default async (req, context) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\/?/, "");
  const method = req.method;
  const ip = context.ip || "x";
  let body = {};
  if (method !== "GET" && method !== "DELETE") {
    try { body = await req.json(); } catch { body = {}; }
  }

  // --- stato accesso
  if (path === "me") {
    const a = await getAuth();
    return json({ configurato: !!a, loggato: !!(a && verifySession(a.secret, getCookie(req, COOKIE))) });
  }

  // --- prima configurazione: richiede il codice monouso
  if (path === "setup" && method === "POST") {
    if (await getAuth()) return json({ errore: "Accesso già configurato." }, 409);
    const { codice, password } = body;
    if (!codice || sha256(String(codice)) !== SETUP_HASH) return json({ errore: "Link di attivazione non valido." }, 403);
    if (!password || String(password).length < 10) return json({ errore: "La password deve avere almeno 10 caratteri." }, 400);
    const rec = { pw: hashPassword(String(password)), secret: crypto.randomBytes(32).toString("hex"), creato: new Date().toISOString() };
    await authStore().setJSON("admin", rec);
    return json({ ok: true }, 200, { "set-cookie": cookie(signSession(rec.secret), 30 * 86400) });
  }

  if (path === "login" && method === "POST") {
    const a = await getAuth();
    if (!a) return json({ errore: "Accesso non ancora configurato." }, 409);
    const f = await tooMany(ip);
    if (f.blocked) return json({ errore: "Troppi tentativi. Riprova tra 15 minuti." }, 429);
    if (!body.password || !checkPassword(String(body.password), a.pw)) {
      f.r.n++; await f.s.setJSON("fail/" + ip, f.r);
      return json({ errore: "Password errata." }, 401);
    }
    await f.s.delete("fail/" + ip);
    return json({ ok: true }, 200, { "set-cookie": cookie(signSession(a.secret), 30 * 86400) });
  }

  if (path === "logout") return json({ ok: true }, 200, { "set-cookie": cookie("", 0) });

  // --- contatore anonimo del gioco: pubblico, accetta solo i passaggi previsti
  if (path === "conta" && method === "POST") {
    const sito = req.headers.get("sec-fetch-site");
    if (!PASSI.includes(body.p) || (sito && sito !== "same-origin")) return json({ errore: "Non valido" }, 400);
    // "social2": visite da Facebook/Instagram dopo il cambio di pubblico del 28/12/2026 (prima erano quasi tutte over 65)
    await contaPasso(body.p, body.da === "social" ? "social2" : body.da === "prova" ? "prova" : "altro");
    return new Response(null, { status: 204 });
  }

  // --- da qui in poi serve l'accesso
  if (!(await isLogged(req))) return json({ errore: "Non autorizzato" }, 401);

  if (path === "password" && method === "POST") {
    const a = await getAuth();
    if (!checkPassword(String(body.attuale || ""), a.pw)) return json({ errore: "Password attuale errata." }, 401);
    if (!body.nuova || String(body.nuova).length < 10) return json({ errore: "Almeno 10 caratteri." }, 400);
    a.pw = hashPassword(String(body.nuova));
    a.secret = crypto.randomBytes(32).toString("hex");
    await authStore().setJSON("admin", a);
    return json({ ok: true }, 200, { "set-cookie": cookie(signSession(a.secret), 30 * 86400) });
  }

  if (path === "conta" && method === "GET") return json({ passi: PASSI, giorni: await leggiPassi() });

  if (path === "leads" && method === "GET") return json({ leads: await allLeads(), stati: STATI });

  if (path === "leads" && method === "POST") {
    const lista = Array.isArray(body.leads) ? body.leads : [body];
    const esistenti = await allLeads();
    const chiavi = new Set(esistenti.flatMap((l) => [l.email, l.telefono].filter(Boolean)));
    const creati = []; let doppi = 0;
    for (const d of lista.slice(0, 2000)) {
      const l = leadFromForm(d.fonteForm || "manuale", d, { canale: d.canale || "Manuale", creato: d.creato, risposteMeta: d.risposteMeta });
      if (d.fonte) l.fonte = String(d.fonte).slice(0, 80);
      if (d.messaggio && !l.messaggio) l.messaggio = String(d.messaggio).slice(0, 4000);
      if (!l.nome && !l.email && !l.telefono) continue;
      if (body.saltaDoppi && ((l.email && chiavi.has(l.email)) || (l.telefono && chiavi.has(l.telefono)))) { doppi++; continue; }
      l.note[0].testo = "Lead inserito: " + l.fonte;
      await saveLead(l); creati.push(l);
      if (l.email) chiavi.add(l.email); if (l.telefono) chiavi.add(l.telefono);
    }
    return json({ creati: creati.length, doppi, leads: creati });
  }

  const m = path.match(/^leads\/([\w-]+)(\/nota)?$/);
  if (m) {
    const s = leadsStore();
    const key = "lead/" + m[1];
    const lead = await s.get(key, { type: "json" });
    if (!lead) return json({ errore: "Lead non trovato" }, 404);
    const now = new Date().toISOString();
    if (m[2] && method === "POST") {
      const testo = String(body.testo || "").trim().slice(0, 4000);
      if (!testo) return json({ errore: "Nota vuota" }, 400);
      lead.note.unshift({ t: now, tipo: String(body.tipo || "nota").slice(0, 20), testo });
      lead.aggiornato = now;
      await s.setJSON(key, lead);
      return json({ lead });
    }
    if (method === "PATCH") {
      for (const k of EDITABILI) if (k in body) {
        if (k === "stato" && !STATI.includes(body.stato)) continue;
        if (k === "stato" && body.stato !== lead.stato) lead.note.unshift({ t: now, tipo: "sistema", testo: `Stato: ${lead.stato} → ${body.stato}` });
        lead[k] = k === "valore" ? Number(body.valore) || 0 : k === "tag" ? (Array.isArray(body.tag) ? body.tag.slice(0, 20).map((x) => String(x).slice(0, 40)) : []) : String(body[k] ?? "").slice(0, 4000);
      }
      lead.aggiornato = now;
      await s.setJSON(key, lead);
      return json({ lead });
    }
    if (method === "DELETE") { await s.delete(key); return json({ ok: true }); }
  }

  return json({ errore: "Non trovato" }, 404);
};

export const config = { path: "/api/*" };
