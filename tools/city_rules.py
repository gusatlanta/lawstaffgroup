"""State rules that shape a legal hire, one list per city page (CITY_RULES_v1, 2026-11-30).

Rendered by tools/build_seo_pages.py as the "Hiring Legal Staff in <state>" panel on each
locations/<city>.html page. Staff Financial's national city pages carry a state-rules
paragraph for the same metros; these are written for legal hiring (pay posting laws,
paralegal credentials, in-house counsel registration, background checks) and do not repeat
the business-law "notes" already on each city page. Keep each line general and accurate:
the page labels them general information, not legal advice.

Plain text only. No "&", no em or en dashes.
"""

CITY_RULES = {
    "atlanta": [
        "Georgia has no law requiring pay ranges in job postings, but candidates moving from states that have one expect a number, so we set the range with you first.",
        "Georgia does not license paralegals. A certificate or degree is a hiring choice, not a legal requirement.",
        "Real estate closings in Georgia are conducted by attorneys, so closing paralegals here work under a lawyer from contract to recording.",
        "Georgia's professional conduct rules bar agreements that limit where a lawyer can practice after leaving a firm, which keeps attorneys free to move.",
    ],
    "new-york": [
        "New York State and New York City both bar employers from asking candidates about their pay history.",
        "Lawyers admitted in another state can register as in-house counsel in New York under the Court of Appeals' rules, with limits on court work and outside clients.",
        "New York City's Fair Chance Act puts a criminal background check after a conditional offer, which affects when a legal employer can run one.",
    ],
    "los-angeles": [
        "California requires employers with 15 or more employees to put a pay scale in every job posting.",
        "Business and Professions Code section 6450 sets education standards for anyone working as a paralegal in California, plus continuing legal education every two years.",
        "California bars questions about an applicant's salary history.",
        "The state Fair Chance Act and the Los Angeles fair chance ordinance limit when an employer can ask about criminal history.",
    ],
    "san-francisco": [
        "Employers with 15 or more employees must include a pay scale in each posting, and no California employer may ask about salary history.",
        "To use the paralegal title in California, a candidate must meet the education rules in Business and Professions Code section 6450 and keep up with required continuing education.",
        "California Rules of Court rule 9.46 lets lawyers admitted elsewhere register as in-house counsel for a California employer.",
        "San Francisco's Fair Chance Ordinance adds its own limits on background checks to the statewide rules.",
    ],
    "chicago": [
        "Illinois employers with 15 or more employees must list the pay scale and a general description of benefits in job postings.",
        "Illinois bars employers from asking candidates about their wage or salary history.",
        "Lawyers licensed elsewhere can work as house counsel in Illinois after registering under Supreme Court Rule 716.",
    ],
    "dallas": [
        "Texas has no state law requiring pay ranges in postings, though candidates relocating from states with one usually expect a number.",
        "Texas enforces reasonable non-compete agreements under its Business and Commerce Code, so we ask what a candidate signed at their last job.",
        "The Texas Board of Legal Specialization offers board certification for paralegals in several practice areas, and some firms ask for it.",
        "Texas has no state personal income tax, which helps when recruiting attorneys from other states.",
    ],
    "houston": [
        "Paralegals in Texas can earn board certification from the Texas Board of Legal Specialization, a credential some Houston litigation firms prefer.",
        "Texas courts enforce non-competes that are reasonable in time, area and scope, which matters when hiring from a competing firm or company.",
        "No Texas statute requires a pay range in a posting. We still agree on one with you before candidates hear about the role.",
    ],
    "austin": [
        "Texas does not require pay ranges in postings, but many Austin candidates come from states that do, so the job order includes one.",
        "With no state income tax, Texas offers are simple to compare for attorneys and paralegals relocating from California or the coasts.",
        "Before an offer, we ask about any non-compete a candidate signed, because Texas will enforce a reasonable one.",
    ],
    "miami": [
        "Florida has no statewide pay range posting law. We still set a range with you before contacting candidates.",
        "Florida enforces reasonable restrictive covenants by statute, and a 2025 law strengthened non-competes for higher earners.",
        "The Florida Bar runs a voluntary Florida Registered Paralegal program, and some firms ask for the credential.",
        "Lawyers admitted in another state can serve as Authorized House Counsel for a Florida employer under the Bar's rules.",
    ],
    "boston": [
        "Massachusetts requires employers with 25 or more employees to include a pay range in job postings.",
        "The state bars employers from asking candidates about their salary history.",
        "Non-competes cannot be enforced against non-exempt employees in Massachusetts, which covers many hourly paralegals and legal assistants.",
    ],
    "washington-dc": [
        "The District requires a pay range and a description of health benefits in job postings, and it bars questions about pay history.",
        "Court of Appeals Rule 49 lets some lawyers work in the District without D.C. admission, such as in-house counsel and lawyers practicing before federal agencies, under set conditions.",
        "Many government contractor legal roles require a security clearance the candidate already holds or can obtain, which we confirm early.",
    ],
    "seattle": [
        "Washington employers with 15 or more employees must include a wage scale or salary range and a description of benefits in postings.",
        "Washington's Fair Chance Act limits when an employer can ask about criminal records.",
        "Lawyers licensed in another state can practice as house counsel for a Washington employer after registering under Admission and Practice Rule 8(f).",
    ],
    "denver": [
        "Colorado's Equal Pay for Equal Work Act requires a pay range and a general description of benefits in postings for Colorado jobs, including remote ones.",
        "Colorado now licenses Legal Paraprofessionals to handle some family law matters, a role that sits between paralegal and attorney.",
        "Lawyers admitted elsewhere can apply for single-client certification to work as in-house counsel in Colorado.",
    ],
    "charlotte": [
        "North Carolina has no pay range posting law, but bank and fintech candidates often expect a number, so we set one with you.",
        "The North Carolina State Bar certifies paralegals who meet its education and exam standards, and some Charlotte firms ask for that credential.",
        "North Carolina enforces non-competes only when they are written, signed, reasonable and supported by consideration.",
    ],
    "nashville": [
        "Tennessee has no pay range posting law. We agree on a range with you before the search opens.",
        "Lawyers licensed in another state can register as in-house counsel under Tennessee Supreme Court Rule 7.",
        "Tennessee does not tax wages, which makes relocation offers easier to weigh.",
    ],
    "phoenix": [
        "Arizona has no statewide pay range posting law.",
        "Arizona licenses Legal Paraprofessionals who can give limited legal advice in some practice areas, and it allows law firms with owners who are not lawyers.",
        "Arizona certifies legal document preparers, who prepare documents for people without a lawyer under their own set of rules.",
    ],
}
