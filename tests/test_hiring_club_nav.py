"""Hiring Club tab in the top nav, and the Join the Club section on the home page."""
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NAV_HREF = "https://100xrecruiting.com/hiring-club?b=lawstaff"
JOIN_HREF = "https://100xrecruiting.com/hiring-club/join?register=1&b=lawstaff#join-form"
PILL = (
    'href="' + NAV_HREF + '" style="font-weight:700;white-space:nowrap;">Hiring Club'
    '<span style="display:inline-block;margin-left:.35rem;padding:.08rem .45rem;'
    'border-radius:999px;background:#f97316;color:#0b1f3a;font-size:.62rem;font-weight:800;'
    'letter-spacing:.06em;vertical-align:super;">JOIN</span>'
)
HOMES = ["index.html"]


def _html_files():
    return [p for p in ROOT.rglob("*.html") if "node_modules" not in p.parts]


def _has_nav(text):
    return 'class="nav-links"' in text or 'id="navLinks"' in text


class HiringClubNavTest(unittest.TestCase):
    def test_every_nav_has_the_join_pill(self):
        missing = []
        checked = 0
        for path in _html_files():
            text = path.read_text(encoding="utf-8")
            if not _has_nav(text):
                continue
            checked += 1
            if PILL not in text:
                missing.append(str(path.relative_to(ROOT)))
        self.assertGreater(checked, 0)
        self.assertEqual(missing, [])

    def test_home_join_section_button(self):
        for rel in HOMES:
            text = (ROOT / rel).read_text(encoding="utf-8")
            self.assertIn('id="join-the-club"', text, rel)
            self.assertEqual(text.count('class="jtc-btn"'), 1, rel)
            self.assertIn(
                'class="jtc-btn" href="' + JOIN_HREF + '">Join the Club</a>',
                text,
                rel,
            )
            price = text.find("$99 ")
            line = text.find("Or $990 a year (two months free).")
            button = text.find('class="jtc-btn"')
            self.assertTrue(0 <= price < line < button, rel)



if __name__ == "__main__":
    unittest.main()
