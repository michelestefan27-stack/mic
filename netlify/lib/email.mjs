import nodemailer from "nodemailer";

// Credenziali SMTP: le inserisce Michele nelle variabili d'ambiente di Netlify (mai nel codice).
// SMTP_USER = michele.stefan@steconsult.it · SMTP_PASS = password della casella
// Facoltative: SMTP_HOST (default smtps.aruba.it) · SMTP_PORT (default 465) · MAIL_FROM
export const mailReady = () => !!(process.env.SMTP_USER && process.env.SMTP_PASS);

const FIRMA = `Michele Stefan
Steconsult · Consulenza per le PMI
Tel. +39 347 962 8245 · steconsult.it`;

const CALL = "https://steconsult.it/#prenota";
const TEST = "https://steconsult.it/check-up/test/";

const PIANI = {
  "Il pompiere": [
    "Scrivi le 10 decisioni che prendi più spesso e scegline 3 da delegare entro un mese, con regole chiare e un limite di spesa.",
    "Blocca in agenda due mezze giornate a settimana senza telefono: servono a lavorare sull'azienda, non nell'azienda.",
    "Individua la persona chiave senza la quale un reparto si ferma e prepara un vice: chi fa cosa, con quali istruzioni scritte.",
  ],
  "Il pilota automatico": [
    "Scegli 5 numeri da guardare ogni lunedì (fatturato contro budget, margine, incassi, scorte, consegne) e mettili su una pagina sola.",
    "Scrivi su una pagina dove vuoi che sia l'azienda fra 3 anni: fatturato, margine, clienti, persone.",
    "Ogni trimestre confronta i numeri con quella pagina e decidi una sola correzione di rotta, con un responsabile.",
  ],
  "Il venditore nato": [
    "Calcola il margine vero dei tuoi primi 20 clienti, dopo sconti, trasporti e tempo dei commerciali. Di solito qualcuno lavora in perdita.",
    "Metti per iscritto chi può fare sconti, fino a quanto e in cambio di cosa (volumi, pagamenti, durata).",
    "Rivedi i listini partendo dai prodotti e dai clienti più redditizi: la crescita deve portare cassa, non solo fatturato.",
  ],
  "Il regista": [
    "Scrivi il piano dei prossimi 3 anni su una pagina: dove vuoi arrivare, con quali numeri e chi ti serve in squadra.",
    "Scegli il collo di bottiglia che oggi limita di più la crescita (vendite, produzione, persone) e lavora solo su quello per 90 giorni.",
    "Prepara la squadra al passo successivo: chi può prendere più responsabilità e cosa gli serve per farlo.",
  ],
};

function testo(formName, d) {
  const nome = (d.nome || "").split(" ")[0] || "";
  const ciao = nome ? `Ciao ${nome},` : "Ciao,";
  if (formName === "gioco") {
    const prof = d.profilo || "";
    const azioni = PIANI[prof] || PIANI["Il regista"];
    return {
      subject: `Il tuo profilo: ${prof || "il tuo risultato"} · 3 azioni per il 2027`,
      text: `${ciao}

grazie per aver giocato a «Che imprenditore sei?». Il tuo profilo è: ${prof}.
${d.punteggi ? "\nIl tuo mix: " + d.punteggi + "\n" : ""}
Ecco le 3 azioni che ti consiglio per il 2027:

1. ${azioni[0]}

2. ${azioni[1]}

3. ${azioni[2]}

Se vuoi andare più a fondo, il test completo richiede 7 minuti e ti dà le priorità area per area:
${TEST}

Oppure ne parliamo direttamente, 30 minuti in videochiamata, gratis e senza impegno:
${CALL}

A presto,
${FIRMA}`,
    };
  }
  if (formName === "test") {
    return {
      subject: `Il risultato del tuo test: ${d.profilo || "il profilo della tua azienda"}`,
      text: `${ciao}

grazie per aver fatto il test. Il profilo della tua azienda è: ${d.profilo || "-"}.
${d.punteggi ? "\nLe aree: " + d.punteggi + "\n" : ""}
Come promesso, guardo personalmente le tue risposte e ti scrivo entro due giorni lavorativi cosa farei io al tuo posto nelle prime tre aree.

Se preferisci parlarne a voce, scegli tu giorno e ora qui (30 minuti, gratis):
${CALL}

A presto,
${FIRMA}`,
    };
  }
  if (formName === "checklist") {
    return {
      subject: "La tua checklist di autodiagnosi per la PMI",
      text: `${ciao}

ecco la checklist di autodiagnosi che hai richiesto:
https://steconsult.it/check-up/autodiagnosi-pmi.pdf

Se vuoi un risultato più preciso, c'è anche il test online (7 minuti):
${TEST}

A presto,
${FIRMA}`,
    };
  }
  if (formName === "checkup" || formName === "contatti") {
    return {
      subject: "Ho ricevuto la tua richiesta",
      text: `${ciao}

ho ricevuto la tua richiesta, grazie. Ti ricontatto io entro due giorni lavorativi.

Se vuoi, puoi già fissare una call di 30 minuti nel giorno e nell'ora che preferisci:
${CALL}

A presto,
${FIRMA}`,
    };
  }
  return null;
}

export async function sendWelcome(formName, d) {
  if (!mailReady() || !d.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return { sent: false, reason: "non configurata o email mancante" };
  const t = testo(formName, d);
  if (!t) return { sent: false, reason: "modulo senza mail" };
  const tr = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtps.aruba.it",
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await tr.sendMail({
    from: process.env.MAIL_FROM || `Michele Stefan – Steconsult <${process.env.SMTP_USER}>`,
    to: d.email,
    replyTo: process.env.SMTP_USER,
    subject: t.subject,
    text: t.text,
  });
  return { sent: true, subject: t.subject };
}
