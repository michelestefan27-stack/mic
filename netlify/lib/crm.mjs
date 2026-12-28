import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";

export const SETUP_HASH = "8f8f8cee3fb0ccafbef37724fd932ec34eea16a86680322716c0b477d50d100f";
export const STATI = ["Nuovo", "Contattato", "Call fissata", "Proposta", "Cliente", "Perso"];

export const leadsStore = () => getStore({ name: "crm-leads", consistency: "strong" });
export const authStore = () => getStore({ name: "crm-auth", consistency: "strong" });

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });

export const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

export function hashPassword(pw, salt = crypto.randomBytes(16).toString("hex")) {
  const h = crypto.scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex");
  return { salt, h };
}

export function checkPassword(pw, rec) {
  const { h } = hashPassword(pw, rec.salt);
  return crypto.timingSafeEqual(Buffer.from(h, "hex"), Buffer.from(rec.h, "hex"));
}

const b64u = (b) => Buffer.from(b).toString("base64url");

export function signSession(secret, days = 30) {
  const payload = b64u(JSON.stringify({ u: "admin", exp: Date.now() + days * 864e5 }));
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return payload + "." + sig;
}

export function verifySession(secret, tok) {
  if (!tok || !secret) return false;
  const [payload, sig] = tok.split(".");
  if (!payload || !sig) return false;
  const exp = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  if (exp.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(exp), Buffer.from(sig))) return false;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString()).exp > Date.now();
  } catch {
    return false;
  }
}

export function getCookie(req, name) {
  const c = req.headers.get("cookie") || "";
  const m = c.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
  return m ? decodeURIComponent(m[1]) : null;
}

export const newId = () => Date.now().toString(36) + "-" + crypto.randomBytes(4).toString("hex");

const clean = (v, max = 4000) => (v == null ? "" : String(v).trim().slice(0, max));

const FONTI = { gioco: "Gioco «Che imprenditore sei?»", test: "Test online", checkup: "Richiesta check-up", checklist: "Download checklist", contatti: "Modulo contatti" };

export function leadFromForm(formName, d, extra = {}) {
  const now = new Date().toISOString();
  const lead = {
    id: newId(),
    creato: extra.creato || now,
    aggiornato: now,
    fonte: FONTI[formName] || clean(formName, 60) || "Altro",
    canale: extra.canale || "Sito",
    nome: clean(d.nome || d.full_name || d.name, 120),
    azienda: clean(d.azienda || d.company_name || d.company, 160),
    email: clean(d.email, 160).toLowerCase(),
    telefono: clean(d.telefono || d.phone_number || d.phone, 60),
    ruolo: clean(d.ruolo || d.job_title, 120),
    citta: clean(d.citta || d.city, 120),
    messaggio: clean([d.chiamata ? "VUOLE UNA CHIAMATA di 15 minuti per commentare il risultato." : "", d.messaggio || d.tema || d.area || ""].filter(Boolean).join("\n"), 4000),
    profilo: clean(d.profilo, 200),
    punteggi: clean(d.punteggi, 2000),
    risposte: clean(d.risposte, 8000),
    risposteMeta: extra.risposteMeta || null,
    stato: "Nuovo",
    valore: 0,
    prossima: "",
    prossimaNota: "",
    tag: d.chiamata ? ["Vuole chiamata"] : [],
    note: [{ t: now, tipo: "sistema", testo: "Lead arrivato da: " + (FONTI[formName] || formName) }],
  };
  return lead;
}

// Le funzioni avviate dai moduli (modalità Lambda) non supportano la consistenza "strong":
// lì va usato questo archivio, altrimenti il salvataggio fallisce.
export const leadsStoreForm = () => getStore({ name: "crm-leads", consistency: "eventual" });

export async function saveLead(lead, s = leadsStore()) {
  await s.setJSON("lead/" + lead.id, lead);
  return lead;
}

export async function allLeads() {
  const s = leadsStore();
  const { blobs } = await s.list({ prefix: "lead/" });
  const out = await Promise.all(blobs.map((b) => s.get(b.key, { type: "json" })));
  return out.filter(Boolean).sort((a, b) => (a.creato < b.creato ? 1 : -1));
}

// Contatore anonimo del gioco: un segno per ogni passaggio, senza cookie, IP o altri dati di chi gioca.
export const PASSI = ["apre", "guarda", "resta", "inizia", "finisce", "modulo", "lascia"];
const contaStore = () => getStore({ name: "conta-gioco" });
const giornoIT = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });

export async function contaPasso(passo, da) {
  await contaStore().set(`${giornoIT()}/${da}/${passo}/${crypto.randomBytes(8).toString("hex")}`, "1");
}

export async function leggiPassi() {
  const { blobs } = await contaStore().list();
  const g = {};
  for (const { key } of blobs) {
    const [giorno, da, passo] = key.split("/");
    if (!PASSI.includes(passo)) continue;
    ((g[giorno] ||= {})[da] ||= {})[passo] = (g[giorno][da][passo] || 0) + 1;
  }
  return g;
}
