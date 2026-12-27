import { connectLambda } from "@netlify/blobs";
import { leadFromForm, saveLead, leadsStoreForm } from "../lib/crm.mjs";
import { sendWelcome } from "../lib/email.mjs";

// Netlify chiama questa funzione a ogni invio verificato (non spam) di un modulo del sito.
export const handler = async (event) => {
  try {
    connectLambda(event);
    const body = JSON.parse(event.body || "{}");
    const p = body.payload || {};
    const data = p.data || {};
    const formName = p.form_name || data["form-name"] || "modulo";
    const lead = leadFromForm(formName, data, { creato: p.created_at });
    if (!lead.email && !lead.telefono && !lead.nome) return { statusCode: 200, body: "vuoto" };
    try {
      const r = await sendWelcome(formName, data);
      lead.note.unshift({ t: new Date().toISOString(), tipo: "email", testo: r.sent ? `Email automatica inviata: «${r.subject}»` : `Email automatica non inviata (${r.reason})` });
    } catch (e) {
      console.error("email", e);
      lead.note.unshift({ t: new Date().toISOString(), tipo: "sistema", testo: "Email automatica non riuscita: da inviare a mano" });
    }
    await saveLead(lead, leadsStoreForm());
    return { statusCode: 200, body: "ok" };
  } catch (e) {
    console.error("submission-created", e);
    return { statusCode: 500, body: "errore" };
  }
};
