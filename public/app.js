(function () {
  var C = window.CONFIG;
  var $ = function (s) { return document.querySelector(s); };
  var form = $("#form");
  var ETAPES = [], OPEN = [];
  var PDF = "/docs/titre-participation-3x3.pdf";

  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : String(s); return d.innerHTML; }
  function prix(e) { return e && e.tarif !== "" && e.tarif != null && !isNaN(Number(e.tarif)) ? Number(e.tarif) : null; }
  function prixTxt(e) {
    var p = prix(e);
    if (p === null) return "Tarif : communiqué par le Comité";
    if (p === 0) return "Inscription gratuite";
    return "Montant à régler : <strong>" + p.toLocaleString("fr-FR") + " € par équipe</strong>";
  }

  // ---------- étapes (depuis le Google Sheets, onglet « Étapes ») ----------
  function chargerEtapes() {
    return fetch("/api/etapes").then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (j) { if (!j.etapes || !j.etapes.length) throw 0; return j.etapes; })
      .catch(function () { return C.etapes || []; });
  }

  var list = $("#etapes-list"), selE = $("#etape"), selC = $("#categorie");
  function afficherEtapes() {
    list.innerHTML = "";
    OPEN = ETAPES.filter(function (e) { return e.ouvert; });
    ETAPES.forEach(function (e) {
      var d = document.createElement("div");
      d.className = "etape" + (e.ouvert ? "" : " closed");
      var p = prix(e);
      d.innerHTML = "<div><strong></strong><div class='small'></div></div><div class='right'><div class='cats'></div><div class='price'></div></div>";
      d.querySelector("strong").textContent = e.nom;
      d.querySelector(".small").textContent = [e.date, e.lieu].filter(Boolean).join(" · ") + (e.ouvert ? "" : " · inscriptions bientôt ouvertes");
      (e.categories || []).forEach(function (c) { var s = document.createElement("span"); s.textContent = c; d.querySelector(".cats").appendChild(s); });
      d.querySelector(".price").textContent = p === null ? "" : (p === 0 ? "Gratuit" : p.toLocaleString("fr-FR") + " € / équipe");
      list.appendChild(d);
    });
    if (!OPEN.length) {
      form.innerHTML = "<h2>Inscriptions fermées</h2><p>Aucune étape n'est ouverte aux inscriptions pour le moment.</p>";
      return;
    }
    selE.innerHTML = "";
    OPEN.forEach(function (e) {
      var o = document.createElement("option"); o.value = e.onglet; o.textContent = e.nom + (e.date ? " – " + e.date : ""); selE.appendChild(o);
    });
    fillCats();
  }
  function etapeChoisie() { return OPEN.filter(function (x) { return x.onglet === selE.value; })[0]; }
  function fillCats() {
    var e = etapeChoisie();
    selC.innerHTML = "<option value=''>Choisir…</option>";
    (e ? e.categories : []).forEach(function (c) { var o = document.createElement("option"); o.value = c; o.textContent = c; selC.appendChild(o); });
    $("#tarif").innerHTML = prixTxt(e);
  }
  selE.addEventListener("change", fillCats);

  // ---------- joueurs ----------
  var J = $("#joueurs");
  for (var i = 1; i <= 4; i++) {
    var req = i <= 3;
    var b = document.createElement("div"); b.className = "joueur";
    b.innerHTML = "<p>Joueur " + i + (req ? "" : " <em>(facultatif)</em>") + "</p>" +
      "<div class='grid3'>" +
      "<label>Nom" + (req ? " *" : "") + "<input name='j" + i + "_nom' maxlength='40'" + (req ? " required" : "") + "></label>" +
      "<label>Prénom" + (req ? " *" : "") + "<input name='j" + i + "_prenom' maxlength='40'" + (req ? " required" : "") + "></label>" +
      "<label>N° de licence" + (req ? " *" : "") + "<input name='j" + i + "_licence' maxlength='20' placeholder='ex. VT123456'></label>" +
      "</div>" +
      "<label class='check nolic'><input type='checkbox' name='j" + i + "_sans' data-i='" + i + "'><span>Pas de licence FFBB</span></label>" +
      "<div class='nolic-info hidden'>⚠️ Ce joueur devra prendre un <strong>titre de participation 3x3</strong> (Pass Tournoi 3x3) sur <a href='https://www.3x3ffbb.com/' target='_blank' rel='noopener'>3x3ffbb.com</a> pour ce tournoi et le présenter le jour J. <a href='" + PDF + "' target='_blank' rel='noopener'>Voir le guide (PDF)</a></div>";
    J.appendChild(b);
  }
  J.addEventListener("change", function (ev) {
    var t = ev.target; if (!t.dataset || !t.dataset.i) return;
    var lic = form.elements["j" + t.dataset.i + "_licence"];
    lic.disabled = t.checked; if (t.checked) { lic.value = ""; lic.classList.remove("invalid"); }
    lic.placeholder = t.checked ? "Sans licence" : "ex. VT123456";
    t.closest(".joueur").querySelector(".nolic-info").classList.toggle("hidden", !t.checked);
  });

  // ---------- RIB ----------
  function ribHTML() {
    var r = C.rib;
    return "<b>Titulaire</b> " + esc(r.titulaire) + "<br><b>IBAN</b> " + esc(r.iban) + "<br><b>BIC</b> " + esc(r.bic) + (r.banque ? "<br><b>Banque</b> " + esc(r.banque) : "");
  }
  $("#rib").innerHTML = ribHTML(); $("#d-rib").innerHTML = ribHTML();
  var ce = $("#contact"); ce.textContent = C.contactEmail; ce.href = "mailto:" + C.contactEmail;

  // ---------- validation ----------
  var reMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var reTel = /^(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}$/;
  var reLic = /^[A-Za-z0-9]{5,20}$/;
  function val(n) { return (form.elements[n] && form.elements[n].value || "").trim(); }
  function sans(i) { return form.elements["j" + i + "_sans"].checked; }
  function bad(n, msg) { var el = form.elements[n]; if (el) el.classList.add("invalid"); return msg; }

  function validate() {
    form.querySelectorAll(".invalid").forEach(function (e) { e.classList.remove("invalid"); });
    var errs = [];
    if (!val("etape")) errs.push(bad("etape", "Choisissez une étape."));
    if (!val("categorie")) errs.push(bad("categorie", "Choisissez une catégorie."));
    if (!val("equipe")) errs.push(bad("equipe", "Indiquez le nom de l'équipe."));
    if (!reMail.test(val("email"))) errs.push(bad("email", "Email de contact invalide."));
    if (!reTel.test(val("tel"))) errs.push(bad("tel", "Téléphone invalide (format 06 12 34 56 78)."));
    var lic = {};
    for (var i = 1; i <= 4; i++) {
      var n = val("j" + i + "_nom"), p = val("j" + i + "_prenom"), l = val("j" + i + "_licence").toUpperCase().replace(/\s/g, "");
      var any = n || p || l || sans(i);
      if (i <= 3 || any) {
        if (!n) errs.push(bad("j" + i + "_nom", "Joueur " + i + " : nom manquant."));
        if (!p) errs.push(bad("j" + i + "_prenom", "Joueur " + i + " : prénom manquant."));
        if (!sans(i)) {
          if (!reLic.test(l)) errs.push(bad("j" + i + "_licence", "Joueur " + i + " : numéro de licence invalide (ou cochez « Pas de licence »)."));
          else if (lic[l]) errs.push(bad("j" + i + "_licence", "Joueur " + i + " : numéro de licence en double."));
          lic[l] = 1;
        }
      }
    }
    if (!form.elements.consent.checked) errs.push("Merci de cocher la case de certification.");
    return errs;
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var errs = validate();
    $("#error").textContent = errs[0] || "";
    if (errs.length) { var f = form.querySelector(".invalid"); if (f) f.focus(); return; }
    var e = etapeChoisie();
    var data = { onglet: e.onglet, etape: e.onglet, etapeNom: e.nom + (e.date ? " – " + e.date : "") };
    ["categorie", "equipe", "email", "tel", "site"].forEach(function (k) { data[k] = val(k); });
    data.joueurs = [];
    for (var i = 1; i <= 4; i++) {
      var n = val("j" + i + "_nom");
      if (n) data.joueurs.push({ nom: n, prenom: val("j" + i + "_prenom"), sansLicence: sans(i), licence: sans(i) ? "" : val("j" + i + "_licence").toUpperCase().replace(/\s/g, "") });
    }
    var btn = $("#submit"); btn.disabled = true; btn.textContent = "Envoi en cours…";
    fetch("/api/inscription", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "Erreur"); return j; }); })
      .then(function (j) {
        $("#d-equipe").textContent = data.equipe;
        $("#d-ref").textContent = j.reference; $("#d-ref2").textContent = j.reference;
        var m = (j.montant !== undefined && j.montant !== "") ? { tarif: j.montant } : e;
        $("#d-tarif").innerHTML = prixTxt(m);
        var sl = data.joueurs.filter(function (x) { return x.sansLicence; });
        var box = $("#d-nolic");
        if (sl.length) {
          box.innerHTML = "<h3>⚠️ Joueur" + (sl.length > 1 ? "s" : "") + " sans licence</h3><p><strong>" +
            sl.map(function (x) { return esc(x.prenom + " " + x.nom); }).join(", ") + "</strong> " + (sl.length > 1 ? "doivent" : "doit") +
            " obligatoirement prendre une <strong>licence 3x3 pour ce tournoi</strong> (Pass Tournoi 3x3, ou Licence Juniorleague / Superleague) sur <a href='https://www.3x3ffbb.com/' target='_blank' rel='noopener'>3x3ffbb.com</a> ou l'appli 3x3 FFBB, et la présenter le jour du tournoi.</p>" +
            "<a class='btn-pdf' href='" + PDF + "' target='_blank' rel='noopener' download>📄 Télécharger le guide « Prendre un titre de participation 3x3 »</a>";
          box.classList.remove("hidden");
        } else box.classList.add("hidden");
        form.classList.add("hidden"); $("#etapes").classList.add("hidden"); $("#done").classList.remove("hidden");
        window.scrollTo({ top: 0, behavior: "smooth" });
      })
      .catch(function (err) {
        $("#error").textContent = "L'envoi a échoué : " + err.message + ". Réessayez ou écrivez à " + C.contactEmail + ".";
      })
      .finally(function () { btn.disabled = false; btn.textContent = "Envoyer la demande d'inscription"; });
  });

  $("#again").addEventListener("click", function () {
    form.reset();
    form.querySelectorAll("input[name$='_licence']").forEach(function (x) { x.disabled = false; x.placeholder = "ex. VT123456"; });
    form.querySelectorAll(".nolic-info").forEach(function (x) { x.classList.add("hidden"); });
    fillCats(); $("#done").classList.add("hidden"); form.classList.remove("hidden"); $("#etapes").classList.remove("hidden");
  });

  chargerEtapes().then(function (e) { ETAPES = e; afficherEtapes(); });
})();
