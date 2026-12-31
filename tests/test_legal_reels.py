"""Legal video résumés: samples only, Invite to apply, no scraped people."""
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class LegalReels(unittest.TestCase):
    def test_pages_and_sample_labels(self):
        for name in ("reels.html", "watch.html", "invite.html", "shortlist.html", "add-video.html"):
            text = (ROOT / name).read_text(encoding="utf-8")
            self.assertIn("G-8016NR4VR1", text)
            self.assertNotIn("Request interview", text)
        reels = (ROOT / "reels.html").read_text(encoding="utf-8")
        self.assertIn("SAMPLE", reels)
        self.assertIn("made up", reels)
        home = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('id="reelRowHome"', home)
        self.assertIn("js/reels.js", home)

    def test_invite_wording_and_static_handoff(self):
        js = (ROOT / "js/reels.js").read_text(encoding="utf-8")
        self.assertIn("Invite to apply", js)
        self.assertNotIn("Request interview", js)
        self.assertIn("mailto:", js)
        self.assertIn("https://100xrecruiting.com/", js)
        self.assertIn("youtube-nocookie.com/embed/", js)
        data = (ROOT / "js/reels-data.js").read_text(encoding="utf-8")
        self.assertIn("sample: true", data)
        self.assertNotIn("youtube.com", data)
        self.assertNotIn("mailto:", data)
        self.assertNotIn("email", data.lower())

    def test_sample_videos_exist_and_are_labeled_in_data(self):
        data = (ROOT / "js/reels-data.js").read_text(encoding="utf-8")
        for slug in (
            "sample-attorney",
            "sample-paralegal",
            "sample-assistant",
            "sample-contract",
            "sample-lit-para",
            "sample-secretary",
        ):
            self.assertTrue((ROOT / "media/samples" / f"{slug}.mp4").is_file())
            self.assertIn(slug, data)
            self.assertIn("bar:", data)


if __name__ == "__main__":
    unittest.main()
