// Practice desk: the real desk screens with a pretend school and pretend people. Nothing is sent anywhere.
// index.html?demo=agent | ?demo=admin | ?demo=reviewer   ·   send.html?demo=1#practice   ·   ok.html?demo=1#practice
const KEY = "ndwung1-practice-v3";
const role = (() => {
  const v = new URLSearchParams(location.search).get("demo");
  return ["admin", "reviewer", "agent"].includes(v) ? v : "agent";
})();
const ME = { admin: "d-admin", reviewer: "d-rev", agent: "d-agent" }[role];
const FR = (() => { const q = new URLSearchParams(location.search).get("lang"); if (q) return q === "fr";
  try { return localStorage.getItem("desk-lang") === "fr"; } catch { return false; } })();
const ago = (min) => new Date(Date.now() - min * 60000).toISOString();
const blobs = {};

function fresh() {
  const job = "d-job-1";
  return {
    stage: "out",
    staff: [
      { id: "d-admin", full_name: "Light Group (admin)", email: "admin@practice", role: "admin", status: "active" },
      { id: "d-rev", full_name: "Grace Nkeng", email: "grace@practice", phone: "+237 6 70 00 00 01", country: "Cameroon", role: "reviewer", status: "active",
        id_checked: true, agreement_signed: "2026-12-01", training_done: true, test_passed: true },
      { id: "d-agent", full_name: "Ama Owusu", email: "ama@practice", phone: "+233 24 000 0002", country: "Ghana", role: "agent", status: "probation",
        id_checked: true, agreement_signed: "2026-12-10", training_done: true, test_passed: false, pay_per_job: 8 },
    ],
    jobs: [
      { id: job, ref: "NS-2612-PRAC", school_name: "Hillside Academy Kumasi", country: "Ghana", language: "en", fee_paid: true, agent_id: "d-agent",
        status: "working", checklist: { name: "sent", short: "sent", motto: "sent", address: "sent", contact: "sent", type: "sent", curric: "sent", year: "na",
          logo: "sent", stamp: "sent", sign: "sent", head: "sent", s_class: "sent", s_name: "sent", s_sex: "sent", s_birth: "sent", s_rep: "sent", s_board: "sent",
          s_par: "sent", s_phone: "fill", s_town: "sent", s_mat: "na", s_photo: "sent", t_name: "sent", t_job: "sent", t_contact: "sent", t_subj: "sent",
          t_master: "sent", t_photo: "na", j_list: "sent", j_code: "sent", j_coef: "sent", j_teach: "sent", f_items: "sent", f_inst: "sent", f_board: "na",
          f_paid: "na", x_marks: "na", x_other: "fill" },
        school_note: FR ? "La classe JHS 1 B n'est pas dans le formulaire Excel : saisissez-la à partir de la photo du registre. L'année commence le 7 septembre."
          : "Class JHS 1 B is not in the Excel form: please type it from the photo of the register. School year starts on 7 September.",
        desk_note: "", report: null, counts: null, created_at: ago(2900), received_at: ago(1500) },
      { id: "d-job-2", ref: "NS-2612-LBDE", school_name: "Lycée Bilingue de Démo", country: "Cameroun", language: "fr", fee_paid: false, agent_id: null,
        status: "received", checklist: {}, school_note: "", created_at: ago(700), received_at: ago(90) },
      { id: "d-job-3", ref: "NS-2612-SVPS", school_name: "Sunrise View Primary School", country: "Kenya", language: "en", fee_paid: true, agent_id: "d-agent",
        status: "confirmed", checklist: {}, report: "Sunrise View Primary School — 2026/2027\nLoaded: classes 8, students 212, staff 14, class subjects 64, class fees 16, student photos 198\n\nNothing to check.",
        created_at: ago(9000), received_at: ago(8000), sent_at: ago(4000), confirmed_at: ago(2000) },
    ],
    contacts: {
      [job]: { contact_name: "Mrs Abena Mensah", contact_email: "head@hillside.example", contact_phone: "+233 24 555 0001", fee_amount: 40, fee_currency: "USD" },
      "d-job-2": { contact_name: "M. Jean Mballa", contact_email: "proviseur@lbd.example", contact_phone: "+237 6 99 00 00 00", fee_amount: 25000, fee_currency: "XAF" },
      "d-job-3": { contact_name: "Mr Otieno", contact_email: "office@sunrise.example", fee_amount: 40, fee_currency: "USD" },
    },
    job_files: [
      ["Hillside setup form.xlsx", "form", 29521], ["register JHS 1 B.jpg", "form", 180508], ["logo.png", "brand", 7332], ["stamp.jpg", "brand", 22820],
      ["signature.jpg", "brand", 13863], ["ASANTE Abena Kwesi.jpg", "photos", 6524], ["KUMI Ama Abena.jpg", "photos", 6195],
      ["ASANTE Akosua Adwoa.jpg", "photos", 6487], ["BOATENG Kwesi Kojo.jpg", "photos", 6316],
    ].map(([name, sec, size], i) => ({ id: `d-f${i}`, job_id: job, kind: "school", path: `${job}/school/${sec}/${name}`, name, size, added_by: "school",
      created_at: ago(1600 - i), url: "demo/" + encodeURIComponent(name) })),
    events: [
      [ago(2900), "d-admin", "Light Group (admin)", "created the job", "Hillside Academy Kumasi"],
      [ago(1600), null, "school", "school sent a file", "form: Hillside setup form.xlsx"],
      [ago(1590), null, "school", "school sent a file", "form: register JHS 1 B.jpg"],
      [ago(1500), null, "school", "school said everything is sent", ""],
      [ago(1400), "d-admin", "Light Group (admin)", "assigned the job", "Ama Owusu"],
    ].map(([at, sid, who, action, detail], i) => ({ id: i + 1, job_id: job, staff_id: sid, who, action, detail, at })),
    seq: 100,
  };
}
let D;
try { D = JSON.parse(sessionStorage.getItem(KEY)) || fresh(); } catch { D = fresh(); }
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(D)); } catch { /* */ } };
export function reset() { D = fresh(); save(); }
const me = () => D.staff.find((s) => s.id === ME);
const log = (job_id, action, detail = "", who = me()) => {
  D.events.push({ id: ++D.seq, job_id, staff_id: who?.id ?? null, who: who?.full_name ?? who ?? "system", action, detail, at: new Date().toISOString() });
  save();
};
const visible = (table, rows) => {
  if (role !== "agent") return rows;
  if (table === "jobs") return rows.filter((j) => j.agent_id === ME);
  if (table === "events") return rows.filter((e) => e.staff_id === ME);
  if (table === "job_files") return rows.filter((f) => D.jobs.find((j) => j.id === f.job_id && j.agent_id === ME));
  if (table === "staff") return rows.filter((s) => s.id === ME);
  return rows;
};

function query(table) {
  const st = { f: [], ord: null, lim: null, single: false };
  const api = {
    select() { return api; },
    eq(k, v) { st.f.push((r) => r[k] === v); return api; },
    in(k, vs) { st.f.push((r) => vs.includes(r[k])); return api; },
    order(k, o = {}) { st.ord = [k, o.ascending !== false]; return api; },
    limit(n) { st.lim = n; return api; },
    single() { st.single = true; return api; },
    then(res, rej) {
      let rows = visible(table, (D[table] || []).filter((r) => st.f.every((f) => f(r))));
      if (st.ord) { const [k, asc] = st.ord; rows = [...rows].sort((a, b) => ((a[k] ?? "") > (b[k] ?? "") ? 1 : -1) * (asc ? 1 : -1)); }
      if (st.lim) rows = rows.slice(0, st.lim);
      const data = st.single ? rows[0] ?? null : rows;
      return Promise.resolve({ data, error: st.single && !rows[0] ? { message: "Not found" } : null }).then(res, rej);
    },
  };
  return api;
}

const session = () => (D.stage === "out" ? null : { access_token: "practice", user: { id: ME } });
export const sb = {
  from: query,
  auth: {
    getSession: async () => ({ data: { session: session() } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signInWithPassword: async ({ email, password }) => {
      if (!email || !password) return { error: { message: "Type any e-mail and password (practice)." } };
      D.stage = D.enrolled ? "mfa" : "enroll"; save(); return { error: null };
    },
    signOut: async () => { D.stage = "out"; save(); },
    resetPasswordForEmail: async () => ({}),
    updateUser: async () => ({ error: null }),
    mfa: {
      getAuthenticatorAssuranceLevel: async () => ({ data: { currentLevel: D.stage === "in" ? "aal2" : "aal1", nextLevel: "aal2" } }),
      listFactors: async () => ({ data: { totp: D.enrolled ? [{ id: "f1", status: "verified" }] : [], all: [] } }),
      unenroll: async () => ({}),
      enroll: async () => ({ data: { id: "f1", totp: { qr_code: "demo/practice-qr.png", secret: "JBSW Y3DP EHPK 3PXP" } } }),
      challengeAndVerify: async ({ code }) => {
        if (!/^\d{6}$/.test(String(code))) return { error: { message: "bad" } };
        D.enrolled = true; D.stage = "in"; save(); return { error: null };
      },
    },
  },
  storage: {
    from: () => ({
      uploadToSignedUrl: async (path, _t, blob) => { blobs[path] = URL.createObjectURL(blob); return { error: null }; },
    }),
  },
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function job(id) { const j = D.jobs.find((x) => x.id === id); if (!j) throw new Error("Job not found"); return j; }

export async function fn(name, a) {
  await wait(250);
  if (name === "school") return school(a);
  const m = me();
  switch (a.action) {
    case "me": return { me: m };
    case "contacts": return { contacts: Object.entries(D.contacts).map(([id, c]) => ({ id, ...c })) };
    case "view": {
      const f = D.job_files.find((x) => x.id === a.file_id);
      log(f.job_id, "looked at a file", f.name);
      return { url: f.url || blobs[f.path] || "", name: f.name };
    }
    case "save_form": return { path: `${a.job_id}/final/form-${Date.now()}.xlsx`, token: "practice" };
    case "form_saved": {
      const j = job(a.job_id);
      D.job_files.push({ id: `d-f${++D.seq}`, job_id: j.id, kind: "final", path: a.path, name: "Setup form (checked).xlsx", size: a.size, added_by: m.full_name,
        created_at: new Date().toISOString(), url: blobs[a.path] });
      if (j.status === "received") j.status = "working";
      log(j.id, "saved the checked form", a.summary || "");
      return { ok: true };
    }
    case "submit": { const j = job(a.job_id); j.status = "review"; if (a.note) j.desk_note = a.note; log(j.id, "sent the job for checking", a.note || ""); return { ok: true }; }
    case "send_back": { const j = job(a.job_id); j.status = "working"; j.desk_note = a.note || ""; log(j.id, "sent the job back to the agent", a.note || ""); return { ok: true }; }
    case "build": {
      const j = job(a.job_id); j.status = "building"; log(j.id, "approved and started the build"); save();
      setTimeout(() => {
        const extra = D.job_files.some((f) => f.job_id === j.id && f.kind === "final") ? 6 : 0;
        j.status = "sent"; j.sent_at = new Date().toISOString();
        j.counts = { classes: 3 + (extra ? 1 : 0), students: 24 + extra, staff: 6, class_subjects: 7, class_fees: 4, student_photos: 4 };
        j.report = `${j.school_name} — 2026/2027\nLoaded: classes ${j.counts.classes}, students ${j.counts.students}, staff 6, class subjects 7, class fees 4, student photos 4\n\nTo check:\n  - School year dates were not sent: the country's usual dates were used.`;
        log(j.id, "built the school file and e-mailed it to the school", `${j.counts.students} students → head@hillside.example`, "build robot");
      }, 6000);
      return { ok: true };
    }
    case "assign": { const j = job(a.job_id); j.agent_id = a.agent_id || null; if (a.agent_id && j.status === "received") j.status = "working";
      log(j.id, "assigned the job", D.staff.find((s) => s.id === a.agent_id)?.full_name || "nobody"); return { ok: true }; }
    case "edit_job": { const j = job(a.job_id); if (a.fee_paid !== undefined) j.fee_paid = a.fee_paid; log(j.id, "changed the job details", "fee_paid"); return { ok: true }; }
    case "cancel": { const j = job(a.job_id); j.status = "cancelled"; log(j.id, "cancelled the job"); return { ok: true }; }
    case "delete_now": { const j = job(a.job_id); const n = D.job_files.filter((f) => f.job_id === j.id).length; D.job_files = D.job_files.filter((f) => f.job_id !== j.id);
      j.status = "deleted"; log(j.id, "deleted the school's files", `${n} files`); return { ok: true }; }
    case "link": return { link: "https://ndwung1.com/desk/send.html#3f9c2b7e51d04a8b9e6a1c55d2e0f4b7a9c3", ok_link: "ok.html?demo=1#practice" };
    case "create_job": {
      const id = `d-job-${++D.seq}`;
      D.jobs.unshift({ id, ref: `NS-2612-P${D.seq}`, school_name: a.school_name || "New school", country: a.country, language: a.language || "en",
        fee_paid: !!a.fee_paid, agent_id: null, status: "waiting", checklist: {}, created_at: new Date().toISOString() });
      D.contacts[id] = { contact_name: a.contact_name, contact_email: a.contact_email, contact_phone: a.contact_phone, fee_amount: a.fee_amount, fee_currency: a.fee_currency };
      log(id, "created the job", a.school_name); return { job: { id }, link: "send.html?demo=1#practice" };
    }
    case "add_staff": {
      D.staff.push({ id: `d-s${++D.seq}`, full_name: a.full_name, email: a.email, phone: a.phone, country: a.country, role: a.role || "agent", status: "probation" });
      log(null, "added a person to the desk", `${a.full_name} (${a.role || "agent"})`); return { ok: true };
    }
    case "set_staff": { const s = D.staff.find((x) => x.id === a.id); Object.assign(s, Object.fromEntries(Object.entries(a).filter(([k]) => !["action", "id", "job_id", "note"].includes(k))));
      log(null, "changed a person's details", s.full_name); return { ok: true }; }
  }
  throw new Error("Not in practice mode");
}

function school(a) {
  const j = D.jobs[0];
  const files = () => D.job_files.filter((f) => f.job_id === j.id && f.kind === "school");
  switch (a.action) {
    case "info": return { ref: j.ref, school: j.school_name, language: j.language, status: j.status, checklist: j.checklist, note: j.school_note,
      open: ["waiting", "received", "working"].includes(j.status), files: files().map((f) => ({ id: f.id, name: f.name, size: f.size, section: f.path.split("/")[2] })) };
    case "upload": return { path: `${j.id}/school/${a.section}/${Date.now()}-${a.name}`, token: "practice" };
    case "uploaded": D.job_files.push({ id: `d-f${++D.seq}`, job_id: j.id, kind: "school", path: a.path, name: a.name, size: a.size, created_at: new Date().toISOString(),
      url: blobs[a.path] }); log(j.id, "school sent a file", a.name, "school"); return { ok: true };
    case "remove": D.job_files = D.job_files.filter((f) => f.id !== a.file_id); save(); return { ok: true };
    case "checklist": j.checklist = a.checklist; j.school_note = a.note; save(); return { ok: true };
    case "done": if (j.status === "waiting") j.status = "received"; log(j.id, "school said everything is sent", "", "school"); return { ok: true };
    case "confirm": if (j.status === "sent") { j.status = "confirmed"; log(j.id, "school confirmed NDWUNG1 works", "", "school"); } return { ok: true, school: j.school_name };
  }
  throw new Error("Not in practice mode");
}

export function banner(lang) {
  const fr = lang === "fr";
  const base = location.pathname.replace(/[^/]*$/, "");
  const el = document.createElement("div");
  el.style.cssText = "background:#d9a400;color:#1d2421;padding:8px 18px;font-weight:600;display:flex;gap:14px;flex-wrap:wrap;align-items:center";
  el.innerHTML = `<span>${fr ? "BUREAU D'ENTRAÎNEMENT — fausses données, rien n'est envoyé" : "PRACTICE DESK — pretend data, nothing is sent"}</span>
    <a href="${base}index.html?demo=agent" style="color:#1d2421">${fr ? "Agent" : "As agent"}</a>
    <a href="${base}index.html?demo=reviewer" style="color:#1d2421">${fr ? "Vérificateur" : "As reviewer"}</a>
    <a href="${base}index.html?demo=admin" style="color:#1d2421">${fr ? "Administrateur" : "As admin"}</a>
    <a href="${base}send.html?demo=1#practice" style="color:#1d2421">${fr ? "Page de l'établissement" : "School's page"}</a>
    <a href="#" id="demo-reset" style="color:#1d2421">${fr ? "Recommencer" : "Start again"}</a>`;
  document.body.prepend(el);
  el.querySelector("#demo-reset").onclick = (e) => { e.preventDefault(); reset(); location.reload(); };
}
