// Shared bits for the NDWUNG1 Setup Desk pages. The publishable key below is meant to be public:
// the database only lets people read what the rules allow, and every change goes through the desk functions.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import * as practice from "./demo.js";

export const DEMO = new URLSearchParams(location.search).has("demo");

export const SUPA_URL = "https://ecktvnqotamiciepgpha.supabase.co";
export const SUPA_KEY = "sb_publishable_5Q4fuPSPqOoiVE80UcVqiw_sqc4qBmx";
export const sb = DEMO ? practice.sb : createClient(SUPA_URL, SUPA_KEY, { auth: { persistSession: true, detectSessionInUrl: true } });
export const practiceBanner = practice.banner;

export async function fn(name, body, withSession = true) {
  if (DEMO) return practice.fn(name, body);
  const headers = { "Content-Type": "application/json", apikey: SUPA_KEY };
  if (withSession) {
    const { data } = await sb.auth.getSession();
    if (data.session) headers.Authorization = `Bearer ${data.session.access_token}`;
  }
  const r = await fetch(`${SUPA_URL}/functions/v1/${name}`, { method: "POST", headers, body: JSON.stringify(body) });
  let out = {};
  try { out = await r.json(); } catch { /* empty */ }
  if (!r.ok) throw new Error(out.error || `Error ${r.status}`);
  return out;
}

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export function when(iso, lang) {
  if (!iso) return "";
  return new Date(iso).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
export function size(n) {
  if (!n && n !== 0) return "";
  return n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

export function pickLang() {
  const q = new URLSearchParams(location.search).get("lang");
  if (q === "fr" || q === "en") { try { localStorage.setItem("desk-lang", q); } catch { /* */ } return q; }
  try { const s = localStorage.getItem("desk-lang"); if (s) return s; } catch { /* */ }
  return (navigator.language || "en").toLowerCase().startsWith("fr") ? "fr" : "en";
}
export function saveLang(l) { try { localStorage.setItem("desk-lang", l); } catch { /* */ } }

// make photos smaller before sending (a phone photo of 4 MB becomes ~80 KB), keeping the file name
export async function shrinkPhoto(file, max = 700) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 250000) return file;
  const img = await createImageBitmap(file).catch(() => null);
  if (!img) return file;
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
  if (!blob || blob.size >= file.size) return file;
  return new File([blob], file.name.replace(/\.(png|webp|jpeg)$/i, ".jpg"), { type: "image/jpeg" });
}

export const STATUS = {
  en: { waiting: "Waiting for the school", received: "Received — needs an agent", working: "Being prepared", review: "Waiting for checking",
    building: "Building…", sent: "Sent to the school", confirmed: "School confirmed", failed: "Build failed", cancelled: "Cancelled", deleted: "Files deleted" },
  fr: { waiting: "En attente de l'établissement", received: "Reçu — attend un agent", working: "En préparation", review: "À vérifier",
    building: "Construction…", sent: "Envoyé à l'établissement", confirmed: "Confirmé par l'établissement", failed: "Échec de la construction",
    cancelled: "Annulé", deleted: "Fichiers supprimés" },
};
export const badge = (s, lang) => `<span class="badge s-${esc(s)}">${esc((STATUS[lang] || STATUS.en)[s] || s)}</span>`;

// the checklist the school ticks (same as the PDF)
export const CHECKLIST = {
  en: [
    ["A. The school", [["name", "Full name of the school (and in a second language, if used)"], ["short", "Short name or initials"], ["motto", "Motto"],
      ["address", "Country, town and full address"], ["contact", "School phone and e-mail"], ["type", "Type of school"],
      ["curric", "Curriculum and language(s) of teaching"], ["year", "School year dates; terms / sequences / semesters"],
      ["logo", "Logo"], ["stamp", "School stamp"], ["sign", "Principal's signature"], ["head", "Principal: name, phone, e-mail"]]],
    ["B. Every student", [["s_class", "Class"], ["s_name", "SURNAME, then given names"], ["s_sex", "Sex"], ["s_birth", "Date and place of birth"],
      ["s_rep", "New or repeating"], ["s_board", "Day student or boarder"], ["s_par", "Parent / guardian name and relationship"],
      ["s_phone", "Parent / guardian phone"], ["s_town", "Home town / quarter"], ["s_mat", "Student number (matricule)"], ["s_photo", "Photo of each student"]]],
    ["C. Every staff member", [["t_name", "Name and title"], ["t_job", "Job"], ["t_contact", "Phone and e-mail"], ["t_subj", "Subjects and classes taught"],
      ["t_master", "Class master of"], ["t_photo", "Photo of each staff member"]]],
    ["D. Subjects", [["j_list", "Subjects per class"], ["j_code", "Subject codes"], ["j_coef", "Coefficients / weights"], ["j_teach", "Teacher of each subject"]]],
    ["E. Fees", [["f_items", "Fee items and amounts"], ["f_inst", "Instalments and due dates"], ["f_board", "Boarders' fees"], ["f_paid", "Money already paid"]]],
    ["F. Anything else", [["x_marks", "Marks already given this year"], ["x_other", "Something else (write it in the note)"]]],
  ],
  fr: [
    ["A. L'établissement", [["name", "Nom complet de l'établissement (et dans une deuxième langue, s'il y a lieu)"], ["short", "Nom court ou sigle"], ["motto", "Devise"],
      ["address", "Pays, ville et adresse complète"], ["contact", "Téléphone et e-mail de l'établissement"], ["type", "Type d'établissement"],
      ["curric", "Programme et langue(s) d'enseignement"], ["year", "Dates de l'année ; trimestres / séquences / semestres"],
      ["logo", "Logo"], ["stamp", "Cachet de l'établissement"], ["sign", "Signature du chef d'établissement"], ["head", "Chef d'établissement : nom, téléphone, e-mail"]]],
    ["B. Chaque élève", [["s_class", "Classe"], ["s_name", "NOM, puis prénoms"], ["s_sex", "Sexe"], ["s_birth", "Date et lieu de naissance"],
      ["s_rep", "Nouveau ou redoublant"], ["s_board", "Externe ou interne"], ["s_par", "Parent / tuteur : nom et lien"],
      ["s_phone", "Téléphone du parent / tuteur"], ["s_town", "Ville d'origine / quartier"], ["s_mat", "Matricule"], ["s_photo", "Photo de chaque élève"]]],
    ["C. Chaque membre du personnel", [["t_name", "Nom et civilité"], ["t_job", "Fonction"], ["t_contact", "Téléphone et e-mail"], ["t_subj", "Matières et classes"],
      ["t_master", "Professeur principal de"], ["t_photo", "Photo de chaque membre du personnel"]]],
    ["D. Matières", [["j_list", "Matières par classe"], ["j_code", "Codes des matières"], ["j_coef", "Coefficients"], ["j_teach", "Enseignant de chaque matière"]]],
    ["E. Frais", [["f_items", "Frais et montants"], ["f_inst", "Tranches et dates limites"], ["f_board", "Frais des internes"], ["f_paid", "Sommes déjà payées"]]],
    ["F. Autre chose", [["x_marks", "Notes déjà données cette année"], ["x_other", "Autre chose (écrivez-le dans la note)"]]],
  ],
};
export const TICKS = { en: { sent: "Sent", na: "Not available", fill: "Please fill" }, fr: { sent: "Envoyé", na: "Non disponible", fill: "À remplir" } };

// ---------------- Setup Service money (same rules as the desk function)
export const PRICES = [
  { usd: 45, en: "Up to 300 students", fr: "Jusqu'à 300 élèves" },
  { usd: 65, en: "301 to 1,000 students", fr: "De 301 à 1 000 élèves" },
  { usd: 75, en: "Over 1,000 students", fr: "Plus de 1 000 élèves" },
  { usd: 500, en: "International school (IB or Cambridge)", fr: "Établissement international (IB ou Cambridge)" },
];
// Where agents deposit Light Group's 20%. Leave empty until Light Group gives the account; the desk then says "ask Light Group".
export const PAY_TO = {
  mobile_money: "",   // e.g. "MTN MoMo 6XX XXX XXX — LIGHT GROUP"
  bank: "",           // e.g. "Bank name · account name · IBAN/SWIFT"
};
export const PAY_STATUS = {
  en: { none: "Not reported yet", reported: "Waiting for Light Group to check", confirmed: "20% received ✔", rejected: "Sent back — see the note", settled: "Settled ✔" },
  fr: { none: "Pas encore déclaré", reported: "En attente de vérification par Light Group", confirmed: "20 % reçus ✔", rejected: "Renvoyé — voir la note", settled: "Réglé ✔" },
};
const NO_CENTS = ["XAF", "XOF", "JPY", "KRW", "UGX", "RWF", "GNF", "BIF", "KMF", "DJF", "VND", "CLP", "PYG", "ISK"];
export function money(x, cur) {
  if (x === null || x === undefined || x === "") return "—";
  const d = NO_CENTS.includes(String(cur).toUpperCase()) ? 0 : 2;
  return `${Number(x).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })} ${cur || ""}`.trim();
}

// ---------------- agent tracker (16 Dec 2026)
export const COUNTRY_CODES = ("AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IQ IE IL IT JM JP JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PS PA PG PY PE PH PL PT QA RO RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SR SE CH TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VN YE ZM ZW").split(" ");
export function countryName(code, lang) {
  try { return new Intl.DisplayNames([lang === "fr" ? "fr" : "en"], { type: "region" }).of(code) || code; } catch { return code; }
}
export function countryOptions(lang, selected = "") {
  return COUNTRY_CODES.map((c) => [c, countryName(c, lang)]).sort((a, b) => a[1].localeCompare(b[1]))
    .map(([c, n]) => `<option value="${c}" ${c === selected ? "selected" : ""}>${esc(n)}</option>`).join("");
}
export const isCameroon = (c) => /^(cm|cameroon|cameroun)$/i.test(String(c ?? "").trim());
export const today = () => new Date().toISOString().slice(0, 10);
