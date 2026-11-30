"""Remote legal staffing page, locations/remote.html (REMOTE_PAGE_v1, 2026-11-30).

Completes the Staff Financial location list (27 metro Atlanta areas, 15 U.S. metros and
remote). Rendered by remote_page() in tools/build_seo_pages.py. Plain text only: no "&",
no em or en dashes, no statistics.
"""

REMOTE = dict(
    desc="Remote legal staffing across the U.S. LawStaff Group places remote contract attorneys, paralegals, contract administrators and legal support staff.",
    hero="Contract attorneys, paralegals, contract administrators, docketing and billing staff who work from home for law firms and legal departments in any state.",
    lede="A large share of legal work no longer needs a desk in your office. Contract review, docketing, e-discovery processing, legal billing, medical record review and much of a paralegal's drafting can be done from home, as long as the person is set up securely and knows the jurisdiction the work belongs to.",
    market="We recruit remote legal staff nationwide and match each one to the state whose law and courts the work involves. A remote attorney still needs the right admission for the advice they give, and a remote paralegal filing in your courts needs to know their rules and portals. We confirm both, along with the candidate's workspace and equipment, before you meet anyone.",
    roles=[("Remote contract attorneys", "Admitted attorneys for document review, motion drafting, contract review and leave coverage, on the hours you set."),
           ("Remote paralegals", "Discovery drafting, medical record summaries, entity filings and e-filing in the courts you practice in."),
           ("Remote contract administrators", "Intake queues, playbook reviews, signature routing and CLM upkeep for in-house teams spread across offices."),
           ("Remote docketing and billing staff", "Rules-based calendaring, prebills and e-billing portal submissions for firms that centralize the work.")],
    notes=["A private workspace and a secure, reliable internet connection",
           "Daily use of remote access, document management and e-signature tools",
           "The time zone they work in and the hours they can cover",
           "How they stayed responsive to attorneys they did not sit near"],
    rules=["ABA Formal Opinion 495 says a lawyer may work remotely from a state where they are not admitted, on the law of a state where they are, if local rules allow it and they do not hold themselves out as admitted locally.",
           "Employment and pay rules generally follow where the employee works, including pay range posting laws in states such as Colorado and Washington.",
           "Firms often set their own security rules for remote staff, such as a firm-issued laptop or a VPN, and we put those in the job order."],
    faq=[("Can a remote paralegal file in our state's courts?",
          "Yes, if they know your courts. Most courts accept electronic filing, and we screen for experience with your state's filing system and local rules."),
         ("Can a remote attorney handle work under our state's law?",
          "For advice on your state's law or appearances in its courts, the attorney generally needs to be admitted there, wherever they sit. We match admissions to the work."),
         ("How do you check a remote candidate's setup?",
          "We ask about workspace, equipment, internet and security habits during screening, and we hold candidates to any requirements you list in the job order."),
         ("Do remote hires ever come into the office?",
          "Often for training, trials or closings. Put any in-person days in the job order and we screen for them.")],
)
