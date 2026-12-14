"""After the Mac global check passes: show the Mac download card on ndwung1.com (replaces the "final checks" card)."""
import re
p = "index.html"
s = open(p, encoding="utf-8").read()
if "<!--MAC-CARD " in s:
    s = re.sub(r"<!--MAC-WAIT-->.*?<!--/MAC-WAIT-->\n?", "", s, flags=re.S)
    s = s.replace("<!--MAC-CARD ", "").replace(" MAC-CARD-->", "")
    open(p, "w", encoding="utf-8").write(s)
    print("Mac card shown")
else:
    print("Mac card already shown")
