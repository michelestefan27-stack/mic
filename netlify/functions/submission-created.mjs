import { connectLambda } from "@netlify/blobs";
import { leadFromForm, saveLead } from "../lib/crm.mjs";

// Netlify chiama questa funzione a ogni invio verificato (non spam) di un modulo del sito.
export const handler = async (event) => {
  try {
    connectLambda(event);
    const body = JSON.parse(event.body || "{}");
    const p = body.payload || {};
    const formName = p.form_name || (p.data && p.data["form-name"]) || "modulo";
    const lead = leadFromForm(formName, p.data || {}, { creato: p.created_at });
    if (!lead.email && !lead.telefono && !lead.nome) return { statusCode: 200, body: "vuoto" };
    await saveLead(lead);
    return { statusCode: 200, body: "ok" };
  } catch (e) {
    console.error("submission-created", e);
    return { statusCode: 200, body: "errore" };
  }
};
