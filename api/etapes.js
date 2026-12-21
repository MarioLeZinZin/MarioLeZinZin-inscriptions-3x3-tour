// Renvoie la liste des étapes (onglet « Étapes » du Google Sheets) : noms, dates, lieux, catégories, tarifs, ouverture
module.exports = async (req, res) => {
  try {
    if (!process.env.APPS_SCRIPT_URL) return res.status(500).json({ error: "Configuration serveur manquante" });
    const url = process.env.APPS_SCRIPT_URL + "?action=etapes&secret=" + encodeURIComponent(process.env.APPS_SCRIPT_SECRET || "");
    const r = await fetch(url, { redirect: "follow" });
    const j = await r.json();
    if (!j.ok) return res.status(502).json({ error: "Étapes indisponibles" });
    res.setHeader("Cache-Control", "s-maxage=30, stale-while-revalidate=120");
    return res.status(200).json({ etapes: j.etapes });
  } catch (e) {
    return res.status(502).json({ error: "Étapes indisponibles" });
  }
};
