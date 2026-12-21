// ==========================================================
//  CONFIGURATION — à modifier par le Comité
// ==========================================================
window.CONFIG = {
  comite: "Comité de la Marne de Basketball",
  contactEmail: "cd51basket@gmail.com",

  // ⚠️ Les étapes, les tarifs et l'ouverture des inscriptions se gèrent désormais
  // dans l'onglet « Étapes » du Google Sheets (modifiable à tout moment, sans redéployer).
  // La liste ci-dessous ne sert que de secours si le Sheets est injoignable.
  etapes: [
    {
      id: "cbf",
      onglet: "CBF",            // nom de l'onglet du Google Sheets
      nom: "Étape CBF – Open Start",
      date: "Dimanche 31 janvier 2027",
      lieu: "Gymnase Roland Bourgoin, Reims",
      categories: ["U15F", "U18F"],
      tarif: "",
      ouvert: true
    },
    {
      id: "csb",
      onglet: "CSB",
      nom: "Étape CSB",
      date: "Date à venir",
      lieu: "Châlons-Sarry",
      categories: [],
      tarif: "",
      ouvert: false
    },
    {
      id: "ersm",
      onglet: "ERSM",
      nom: "Étape ERSM",
      date: "Date à venir",
      lieu: "À préciser",
      categories: [],
      tarif: "",
      ouvert: false
    },
    {
      id: "rcb",
      onglet: "RCB",
      nom: "Étape RCB",
      date: "Date à venir",
      lieu: "À préciser",
      categories: [],
      tarif: "",
      ouvert: false
    }
  ],


  // RIB du Comité (seul moyen de paiement)
  rib: {
    titulaire: "COMITE DE LA MARNE DE BASKETBALL",
    iban: "FR76 XXXX XXXX XXXX XXXX XXXX XXX",
    bic: "XXXXXXXXXXX",
    banque: "Nom de la banque"
  }
};
