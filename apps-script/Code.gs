/**
 * Inscriptions 3x3 Tour – Comité de la Marne de Basketball
 * Script à coller dans le Google Sheets : Extensions > Apps Script
 *
 * 1. Remplacez SECRET par une phrase secrète (la même que APPS_SCRIPT_SECRET dans Vercel)
 * 2. Exécutez une fois la fonction "installer" et acceptez les autorisations
 * 3. Déployer > Nouveau déploiement > Application Web
 *      Exécuter en tant que : Moi   |   Qui a accès : Tout le monde
 *    Copiez l'URL (…/exec) dans APPS_SCRIPT_URL sur Vercel
 *
 * Les étapes, les tarifs et l'ouverture des inscriptions se gèrent dans l'onglet « Étapes ».
 */

const SECRET = 'Wemby1991?';
const EMAIL_COMITE = 'cd51basket@gmail.com';
const SITE_URL = 'https://inscriptions-3x3-tour.vercel.app';
const ENVOYER_EMAIL_EQUIPE = true;   // email de confirmation automatique à l'équipe
const PREVENIR_COMITE = true;        // email au Comité à chaque nouvelle demande

const ONGLET_ETAPES = 'Étapes';
const ETAPES_ENTETES = ['Onglet (CBF, CSB…)', "Nom de l'étape", 'Date', 'Lieu', 'Catégories (séparées par des virgules)', 'Tarif par équipe (€)', 'Inscriptions ouvertes'];
const ETAPES_DEFAUT = [
  ['CBF', 'Étape CBF – Open Start', 'Dimanche 31 janvier 2027', 'Gymnase Roland Bourgoin, Reims', 'U15F, U18F', '', true],
  ['CSB', 'Étape CSB', 'Date à venir', 'Châlons-Sarry', '', '', false],
  ['ERSM', 'Étape ERSM', 'Date à venir', 'À préciser', '', '', false],
  ['RCB', 'Étape RCB', 'Date à venir', 'À préciser', '', '', false]
];

const STATUTS = ['En attente de paiement', 'Paiement reçu', 'Validée', "Liste d'attente", 'Refusée', 'Annulée'];
const COULEURS = {
  'En attente de paiement': ['#fff4ce', '#7a5d00'],
  'Paiement reçu': ['#dbeafe', '#1e3a8a'],
  'Validée': ['#d1fae5', '#065f46'],
  "Liste d'attente": ['#ede9fe', '#5b21b6'],
  'Refusée': ['#fee2e2', '#991b1b'],
  'Annulée': ['#e5e7eb', '#374151']
};
const ENTETES = ['Date de demande', 'Référence', 'Statut', 'Étape', 'Catégorie', "Nom d'équipe", 'Email', 'Téléphone',
  'J1 Nom', 'J1 Prénom', 'J1 Licence', 'J2 Nom', 'J2 Prénom', 'J2 Licence',
  'J3 Nom', 'J3 Prénom', 'J3 Licence', 'J4 Nom', 'J4 Prénom', 'J4 Licence',
  'Nb joueurs', 'Joueurs sans licence', 'Montant (€)', 'Date du paiement', 'Notes', 'Statut modifié le'];
const COL_STATUT = 3, COL_MAJ = ENTETES.length;
const SANS_LICENCE = 'SANS LICENCE (titre 3x3 à fournir)';

// ------------------------------------------------------------------ installation
function installer() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  preparerEtapes_(ss);
  lireEtapes_().forEach(e => preparerOnglet_(ss, e.onglet));
  creerRecap_();
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'quandModifie').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('quandModifie').forSpreadsheet(ss).onEdit().create();
  ss.toast('Onglets prêts ✅');
}

function preparerEtapes_(ss) {
  let sh = ss.getSheetByName(ONGLET_ETAPES);
  if (!sh) {
    sh = ss.insertSheet(ONGLET_ETAPES, 0);
    sh.getRange(2, 1, ETAPES_DEFAUT.length, ETAPES_ENTETES.length).setValues(ETAPES_DEFAUT);
  }
  sh.getRange(1, 1, 1, ETAPES_ENTETES.length).setValues([ETAPES_ENTETES])
    .setFontWeight('bold').setBackground('#d7263d').setFontColor('#ffffff').setWrap(true).setVerticalAlignment('middle');
  sh.setFrozenRows(1); sh.setRowHeight(1, 40);
  sh.getRange(2, 7, 100, 1).insertCheckboxes();
  sh.getRange(2, 6, 100, 1).setNumberFormat('0.00 "€"');
  sh.setColumnWidth(1, 120); sh.setColumnWidth(2, 220); sh.setColumnWidth(3, 190); sh.setColumnWidth(4, 230); sh.setColumnWidth(5, 220); sh.setColumnWidth(6, 140); sh.setColumnWidth(7, 140);
  sh.getRange('I1').setValue('ℹ️ Modifiez librement les tarifs, dates et lieux, cochez / décochez pour ouvrir ou fermer une étape. Le site se met à jour en moins d\'une minute. Nouvelle étape : ajoutez une ligne (l\'onglet est créé à la première inscription).').setWrap(true);
  sh.setColumnWidth(9, 380);
}

function preparerOnglet_(ss, nom) {
  const sh = ss.getSheetByName(nom) || ss.insertSheet(nom);
  sh.getRange(1, 1, 1, ENTETES.length).setValues([ENTETES])
    .setFontWeight('bold').setBackground('#14245c').setFontColor('#ffffff').setWrap(true).setVerticalAlignment('middle');
  sh.setFrozenRows(1); sh.setFrozenColumns(3);
  sh.setRowHeight(1, 36);
  const n = sh.getMaxRows() - 1;
  sh.getRange(2, COL_STATUT, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUTS, true).setAllowInvalid(false).build());
  sh.getRange(2, ENTETES.indexOf('Date du paiement') + 1, n, 1)
    .setDataValidation(SpreadsheetApp.newDataValidation().requireDate().build()).setNumberFormat('dd/MM/yyyy');
  const plage = sh.getRange(2, 1, n, ENTETES.length);
  sh.setConditionalFormatRules(STATUTS.map(s => SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied('=$C2="' + s.replace(/"/g, '""') + '"')
    .setBackground(COULEURS[s][0]).setFontColor(COULEURS[s][1]).setRanges([plage]).build()));
  sh.getRange(2, 1, n, 1).setNumberFormat('dd/MM/yyyy HH:mm');
  sh.getRange(2, COL_MAJ, n, 1).setNumberFormat('dd/MM/yyyy HH:mm');
  sh.setColumnWidths(1, ENTETES.length, 120);
  sh.setColumnWidth(COL_STATUT, 170); sh.setColumnWidth(4, 220); sh.setColumnWidth(6, 160); sh.setColumnWidth(7, 200);
  if (!sh.getFilter()) sh.getRange(1, 1, sh.getMaxRows(), ENTETES.length).createFilter();
  return sh;
}

function creerRecap_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const onglets = lireEtapes_().map(e => e.onglet).filter(n => ss.getSheetByName(n));
  if (!onglets.length) return;
  const r = ss.getSheetByName('Suivi') || ss.insertSheet('Suivi', 1);
  r.clear();
  r.getRange('A1').setValue('Suivi des inscriptions 3x3 Tour').setFontWeight('bold').setFontSize(14);
  const tout = '{' + onglets.map(n => "'" + n + "'!A2:Z").join(';') + '}';
  r.getRange('A3').setValue('Équipes par étape, catégorie et statut').setFontWeight('bold');
  r.getRange('A4').setFormula('=IFERROR(QUERY(' + tout + ',"select Col4, Col5, Col3, count(Col2) where Col2 is not null group by Col4, Col5, Col3 label Col4 \'Étape\', Col5 \'Catégorie\', Col3 \'Statut\', count(Col2) \'Équipes\'",0),"Aucune inscription")');
  r.getRange('F3').setValue('Équipes validées').setFontWeight('bold');
  r.getRange('F4').setFormula('=IFERROR(QUERY(' + tout + ',"select Col4, Col5, count(Col2) where Col3 = \'Validée\' group by Col4, Col5 label Col4 \'Étape\', Col5 \'Catégorie\', count(Col2) \'Validées\'",0),"—")');
  r.setColumnWidth(1, 260); r.setColumnWidth(6, 260);
}

// ------------------------------------------------------------------ étapes
function lireEtapes_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ONGLET_ETAPES);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues()
    .filter(r => String(r[0]).trim())
    .map(r => ({
      onglet: String(r[0]).trim().toUpperCase(),
      nom: String(r[1]).trim(),
      date: r[2] instanceof Date ? Utilities.formatDate(r[2], 'Europe/Paris', 'dd/MM/yyyy') : String(r[2]).trim(),
      lieu: String(r[3]).trim(),
      categories: String(r[4]).split(/[,;]/).map(s => s.trim()).filter(Boolean),
      tarif: r[5] === '' || r[5] === null ? '' : Number(r[5]),
      ouvert: r[6] === true
    }));
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.secret !== SECRET) return json_({ ok: false });
  if (p.action === 'etapes') return json_({ ok: true, etapes: lireEtapes_() });
  return json_({ ok: false });
}

// ------------------------------------------------------------------ réception d'une inscription
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.secret !== SECRET) return json_({ ok: false, message: 'non autorisé' });
    const etape = lireEtapes_().filter(x => x.onglet === String(d.onglet || '').toUpperCase())[0];
    if (!etape) return json_({ ok: false, message: 'Étape inconnue' });
    if (!etape.ouvert) return json_({ ok: false, message: 'Les inscriptions pour cette étape sont fermées' });
    if (etape.categories.length && etape.categories.indexOf(d.categorie) < 0) return json_({ ok: false, message: 'Catégorie non proposée pour cette étape' });

    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(etape.onglet) || preparerOnglet_(ss, etape.onglet);
    const joueurs = (d.joueurs || []).slice(0, 4);
    const j = joueurs.slice(); while (j.length < 4) j.push({ nom: '', prenom: '', licence: '' });
    const nbSans = joueurs.filter(x => x.sansLicence).length;
    const ligne = [new Date(), d.reference, STATUTS[0], etape.nom + (etape.date ? ' – ' + etape.date : ''), d.categorie, d.equipe, d.email, d.tel]
      .concat(...j.map(x => [x.nom, x.prenom, x.sansLicence ? SANS_LICENCE : x.licence]))
      .concat([joueurs.length, nbSans, etape.tarif, '', '', new Date()]);
    sh.appendRow(ligne);
    if (!ss.getSheetByName('Suivi') || !String(ss.getSheetByName('Suivi').getRange('A4').getFormula()).includes("'" + etape.onglet + "'")) creerRecap_();
    lock.releaseLock();

    d.etapeTexte = ligne[3]; d.tarif = etape.tarif;
    try { if (ENVOYER_EMAIL_EQUIPE) mailEquipe_(d); } catch (err) { }
    try {
      if (PREVENIR_COMITE) MailApp.sendEmail(EMAIL_COMITE, 'Nouvelle inscription 3x3 ' + etape.onglet + ' : ' + d.equipe + ' (' + d.categorie + ')',
        'Étape : ' + d.etapeTexte + '\nCatégorie : ' + d.categorie + '\nÉquipe : ' + d.equipe + '\nRéférence : ' + d.reference +
        '\nContact : ' + d.email + ' / ' + d.tel + (nbSans ? '\nJoueurs sans licence : ' + nbSans : '') + '\n\n' + ss.getUrl());
    } catch (err) { }
    return json_({ ok: true, montant: etape.tarif });
  } catch (err) {
    return json_({ ok: false, message: 'Erreur : ' + err });
  }
}

function mailEquipe_(d) {
  const js = d.joueurs || [];
  const liste = js.map((x, i) => (i + 1) + '. ' + x.prenom + ' ' + x.nom + ' (' + (x.sansLicence ? 'sans licence' : x.licence) + ')').join('\n');
  const sans = js.filter(x => x.sansLicence);
  const montant = d.tarif === '' ? '' : (Number(d.tarif) === 0 ? 'Inscription gratuite.\n\n' : 'Montant à régler : ' + d.tarif + ' € par virement.\n\n');
  let corps = 'Bonjour,\n\nNous avons bien reçu la demande d\'inscription de l\'équipe « ' + d.equipe + ' » au 3x3 Tour.\n\n' +
    'Étape : ' + d.etapeTexte + '\nCatégorie : ' + d.categorie + '\nRéférence : ' + d.reference + '\n\nJoueurs :\n' + liste + '\n\n' + montant +
    'L\'inscription sera validée à réception du virement. Merci d\'indiquer la référence ' + d.reference + ' dans le libellé du virement.\n\n';
  if (sans.length) {
    corps += '⚠️ JOUEUR(S) SANS LICENCE : ' + sans.map(x => x.prenom + ' ' + x.nom).join(', ') + '\n' +
      'Chaque joueur sans licence FFBB doit obligatoirement prendre une licence 3x3 pour ce tournoi (Pass Tournoi 3x3, ou Licence Juniorleague / Superleague) ' +
      'sur https://www.3x3ffbb.com/ ou l\'appli 3x3 FFBB, et la présenter le jour du tournoi.\n' +
      'Guide pas à pas : ' + SITE_URL + '/docs/titre-participation-3x3.pdf\n\n';
  }
  corps += 'Sportivement,\nLe Comité de la Marne de Basketball\n' + EMAIL_COMITE;
  MailApp.sendEmail({ to: d.email, subject: 'Inscription 3x3 Tour – ' + d.equipe + ' (' + d.reference + ')', body: corps, replyTo: EMAIL_COMITE, name: 'Comité de la Marne de Basketball' });
}

// ------------------------------------------------------------------ suivi des statuts
function quandModifie(e) {
  const r = e.range, sh = r.getSheet();
  if (r.getRow() < 2) return;
  if (lireEtapes_().map(x => x.onglet).indexOf(sh.getName()) < 0) return;
  if (r.getColumn() <= COL_STATUT && r.getLastColumn() >= COL_STATUT) {
    for (let i = 0; i < r.getNumRows(); i++) sh.getRange(r.getRow() + i, COL_MAJ).setValue(new Date());
  }
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// Test manuel depuis l'éditeur (ajoute une ligne d'exemple dans l'onglet CBF)
function testerAjout() {
  const r = doPost({ postData: { contents: JSON.stringify({ secret: SECRET, onglet: 'CBF', reference: '3X3-TEST-0001', categorie: 'U15F', equipe: 'Équipe test', email: EMAIL_COMITE, tel: '06 00 00 00 00',
    joueurs: [{ nom: 'Test', prenom: 'Un', licence: 'AB123456' }, { nom: 'Test', prenom: 'Deux', licence: 'AB123457' }, { nom: 'Test', prenom: 'Trois', sansLicence: true, licence: '' }] }) } });
  Logger.log(r.getContent());
}
