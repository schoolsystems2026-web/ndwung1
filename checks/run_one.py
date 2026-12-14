"""Set up one school (country x curriculum x type) in a fresh database and dump what its users see.

usage: SCHOOLBOX_SQLITE_PATH=/tmp/a.sqlite3 python run_one.py CC curriculum education subsystem out.json
"""
import json
import os
import re
import sys
from html import unescape
from urllib.parse import urldefrag, urlparse

APP = os.environ["NDWUNG1_CODE"]
sys.path.insert(0, APP)
os.chdir(APP)
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
import django  # noqa: E402

django.setup()
from decimal import Decimal  # noqa: E402

from django.core.management import call_command  # noqa: E402
from django.test import Client  # noqa: E402
from django.test.utils import setup_test_environment  # noqa: E402

setup_test_environment()
country, curriculum, education, subsystem, out = sys.argv[1:6]
args = ["--name", "Audit School", "--admin", "admin", "--password", "Audit12345", "--country", country,
        "--curriculum", curriculum, "--education", education]
if subsystem != "-":
    args += ["--subsystem", subsystem]
call_command("install_school", *args, verbosity=0)

from apps.academics import curricula as K  # noqa: E402
from apps.academics.models import ClassSubject, SchoolClass, Subject  # noqa: E402
from apps.core import terms  # noqa: E402
from apps.core.models import AcademicYear, SchoolSettings, Sequence, User  # noqa: E402

s = SchoolSettings.load()
year = AcademicYear.current()
# what the app itself suggests for class names, if it suggests anything
from apps.core import schoolsys
levels = schoolsys.levels(s)
codes = [x[0] for x in K.for_country(country, curriculum)["subjects"]]
K.add_subjects(set(codes), country, curriculum)
subs = list(Subject.objects.all()[:int(os.environ.get("NSUB", "6"))])
admin = User.objects.get(username="admin")
from apps.people.models import Enrollment, Student  # noqa: E402

classes = []
for i, lv in enumerate([levels[0], levels[-1]]):
    c = SchoolClass.objects.create(year=year, name=f"{lv} A", level=lv, level_order=i + 1, class_master=admin)
    classes.append(c)
    for sb in subs:
        ClassSubject.objects.create(school_class=c, subject=sb, coefficient=Decimal(2), teacher=admin)
    for n in range(3):
        st = Student.objects.create(surname=f"Pupil{n}", given_names=f"Test{i}", sex="F" if n % 2 else "M",
                                    date_of_birth=__import__("datetime").date(2012, 3, 4), matricule=f"AU{i}{n}")
        Enrollment.objects.create(student=st, school_class=c)

# marks on the first assessment of term 1
from apps.grading.models import Mark  # noqa: E402

seqs = list(Sequence.objects.filter(term__year=year).order_by("number"))
from apps.people.models import Enrollment as E2  # noqa: E402

for c in classes:
    for cs in c.class_subjects.all():
        for k, en in enumerate(E2.objects.filter(school_class=c)):
            for seq in [q for q in seqs if q.term_id == seqs[0].term_id]:
                val = Decimal(s.mark_out_of) * Decimal(["0.35", "0.62", "0.88"][k])
                Mark.objects.create(student=en.student, class_subject=cs, sequence=seq, value=val.quantize(Decimal("0.01")), entered_by=admin)

cl = Client()
cl.force_login(admin)
sess = cl.session
sess["terms_ok"] = terms.VERSION
sess.save()
lang = s.default_language or "en"
cl.cookies["django_language"] = lang

SKIP = re.compile(r"logout|/delete|/remove|/void|/reset|/restore|/rebuild|/restart|/backup/now|/static/|/media/|\.xlsx|\.csv|"
                  r"\.zip|\.sbk|/download|/export|/file/|/photo|/admin/|/i18n/|/lock|/unlock|/publish|/approve|/hide|/toggle|/games/play")
HREF = re.compile(r'href="([^"#]+)"')
TAGS = re.compile(r"<script.*?</script>|<style.*?</style>|<[^>]+>", re.S)
pages, seen, todo, patterns = {}, set(), ["/"], set()
links_out = set()
while todo and len(seen) < 450:
    url = todo.pop(0)
    pat = re.sub(r"[0-9a-f-]{36}", "ID", url)
    if url in seen or (pat in patterns and "ID" in pat):
        continue
    seen.add(url)
    patterns.add(pat)
    try:
        r = cl.get(url)
    except Exception as e:  # noqa: BLE001
        pages[url] = f"CRASH {type(e).__name__}: {e}"
        continue
    if r.status_code in (301, 302):
        loc = r.get("Location", "")
        if loc.startswith("/") and not SKIP.search(loc):
            todo.append(loc)
        continue
    ct = r.get("Content-Type", "")
    if r.status_code >= 400:
        pages[url] = f"HTTP {r.status_code}"
        continue
    if "pdf" in ct:
        import io

        from pypdf import PdfReader
        try:
            pages[url] = " ".join((pg.extract_text() or "") for pg in PdfReader(io.BytesIO(r.content)).pages[:3])
        except Exception as e:  # noqa: BLE001
            pages[url] = f"PDF error {e}"
        continue
    if "text/html" not in ct:
        continue
    html = r.content.decode("utf-8", "replace")
    pages[url] = re.sub(r"\s+", " ", unescape(TAGS.sub(" ", html)))
    for h in HREF.findall(html):
        h = urldefrag(unescape(h))[0]
        p = urlparse(h)
        if p.scheme in ("http", "https"):
            links_out.add(h)
            continue
        if p.scheme or p.netloc or not h.startswith("/") or SKIP.search(h):
            continue
        if h not in seen:
            todo.append(h)

# report cards: explicitly
from apps.academics.models import SchoolClass as SC  # noqa: E402
from apps.core.models import Term  # noqa: E402

t1 = Term.objects.filter(year=year).order_by("number").first()
from apps.grading import services as GS  # noqa: E402

for seq in t1.sequences.all():
    try:
        GS.publish_sequence(admin, seq)
    except Exception as e:  # noqa: BLE001
        pages["PUBLISH"] = f"publish failed {e}"
for c in SC.objects.all():
    for st in GS.class_students(c):
        try:
            GS.issue_report_card(admin, st, c, t1, lang=lang, reason="")
        except Exception as e:  # noqa: BLE001
            pages["ISSUE"] = f"issue failed {type(e).__name__} {e}"[:300]
from apps.grading.models import ReportCard  # noqa: E402

rc = ReportCard.objects.first()
if rc:
    r = cl.get(f"/results/card/{rc.pk}.pdf")
    if r.status_code == 200:
        import io

        from pypdf import PdfReader
        open(out.replace(".json", ".pdf"), "wb").write(r.content)
        pages["CARD single"] = " ".join((pg.extract_text() or "") for pg in PdfReader(io.BytesIO(r.content)).pages[:2])
for c in SC.objects.all():
    for u in (f"/results/class/{c.pk}/{t1.pk}/", f"/results/class/{c.pk}/{t1.pk}/cards.pdf",
              f"/primary/class/{c.pk}/term/{t1.pk}/", f"/primary/class/{c.pk}/term/{t1.pk}/cards.pdf"):
        try:
            r = cl.get(u)
        except Exception as e:  # noqa: BLE001
            pages["CARD " + u] = f"CRASH {e}"
            continue
        if r.status_code != 200:
            pages["CARD " + u] = f"HTTP {r.status_code}"
            continue
        if "pdf" in r.get("Content-Type", ""):
            import io

            from pypdf import PdfReader
            pages["CARD " + u] = " ".join((pg.extract_text() or "") for pg in PdfReader(io.BytesIO(r.content)).pages[:2])
        else:
            pages["CARD " + u] = re.sub(r"\s+", " ", unescape(TAGS.sub(" ", r.content.decode("utf-8", "replace"))))

info = {"country": country, "curriculum": curriculum, "education": education, "lang": lang, "levels": levels,
        "subjects": [x.name_en for x in Subject.objects.all()][:40], "bands": [b.grade for b in __import__("apps.core.models", fromlist=["GradeBand"]).GradeBand.objects.all()],
        "terms": [t.name_en for t in Term.objects.filter(year=year)], "seqs": [q.name_en for q in seqs],
        "year": [str(year.start_date), str(year.end_date)], "out_of": str(s.mark_out_of), "ministry": s.ministry,
        "currency": s.currency}
json.dump({"info": info, "pages": pages, "links": sorted(links_out)}, open(out, "w"), ensure_ascii=False)
print(country, curriculum, education, len(pages), "pages")
