// Fonction serverless Vercel : reçoit le formulaire et l'envoie au Google Sheets (via Apps Script)
// Variables d'environnement à définir dans Vercel :
//   APPS_SCRIPT_URL  = URL de déploiement de l'application Web Apps Script (se termine par /exec)
//   APPS_SCRIPT_SECRET = la même phrase secrète que SECRET dans le script Apps Script

const reMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const reTel = /^(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}$/;
const reLic = /^[A-Z0-9]{5,20}$/;
const clean = (v, max = 80) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
// empêche l'injection de formules dans Google Sheets
const safe = (v, max) => { const s = clean(v, max); return /^[=+\-@]/.test(s) ? "'" + s : s; };

function reference(etape) {
  const d = new Date();
  const ymd = d.toISOString().slice(2, 10).replace(/-/g, "");
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `3X3-${ymd}-${rnd}`;
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée" });
  try {
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    if (b.site) return res.status(200).json({ reference: "OK" }); // robot (champ piège rempli)

    const joueurs = Array.isArray(b.joueurs) ? b.joueurs.slice(0, 4) : [];
    const errs = [];
    if (!clean(b.etape) || !/^[A-Za-z0-9 _-]{2,20}$/.test(clean(b.onglet, 20))) errs.push("étape");
    if (!clean(b.categorie)) errs.push("catégorie");
    if (!clean(b.equipe)) errs.push("nom d'équipe");
    if (!reMail.test(clean(b.email, 120))) errs.push("email");
    if (!reTel.test(clean(b.tel, 25))) errs.push("téléphone");
    if (joueurs.length < 3) errs.push("3 joueurs minimum");
    joueurs.forEach((j, i) => {
      if (!clean(j.nom) || !clean(j.prenom) || (!j.sansLicence && !reLic.test(clean(j.licence, 20).toUpperCase()))) errs.push(`joueur ${i + 1}`);
    });
    if (errs.length) return res.status(400).json({ error: "Champs invalides : " + errs.join(", ") });

    if (!process.env.APPS_SCRIPT_URL) return res.status(500).json({ error: "Configuration serveur manquante" });

    const ref = reference(b.etape);
    const payload = {
      secret: process.env.APPS_SCRIPT_SECRET || "",
      reference: ref,
      onglet: clean(b.onglet, 20).toUpperCase(),
      etape: safe(b.etapeNom || b.etape, 120),
      categorie: safe(b.categorie, 20),
      equipe: safe(b.equipe, 60),
      email: safe(b.email, 120),
      tel: safe(b.tel, 25),
      joueurs: joueurs.map(j => ({ nom: safe(j.nom, 40), prenom: safe(j.prenom, 40), sansLicence: !!j.sansLicence, licence: j.sansLicence ? "" : safe(String(j.licence).toUpperCase(), 20) }))
    };

    const r = await fetch(process.env.APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      redirect: "follow"
    });
    const txt = await r.text();
    let j; try { j = JSON.parse(txt); } catch (e) { j = null; }
    if (!r.ok || !j) return res.status(502).json({ error: "Enregistrement impossible pour le moment" });
    if (!j.ok) return res.status(400).json({ error: j.message || "Enregistrement impossible pour le moment" });
    return res.status(200).json({ reference: ref, montant: j.montant });
  } catch (e) {
    return res.status(500).json({ error: "Erreur serveur" });
  }
};
