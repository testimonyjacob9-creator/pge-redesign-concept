#!/usr/bin/env python3
"""Builds the static site. Run: python3 build.py
Output paths mirror the live site's existing URLs so redirects stay minimal."""
import os

SITE = "Panoramic Growth Equity"
FONTS = "https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@400;600&family=Inter:wght@400;500;600&display=swap"


# ---------- Shared components ----------
def head(title, desc):
    return f"""<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="{FONTS}">
<link rel="stylesheet" href="/assets/styles.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
"""


def nav_link(href, label, active):
    cur = ' aria-current="page"' if active == href else ""
    return f'<a href="{href}"{cur}>{label}</a>'


def header(active=""):
    sub = "".join(nav_link(h, l, active) for h, l in [
        ("/who-we-are/about-us/", "About us"),
        ("/who-we-are/our-funds/", "Our funds"),
        ("/who-we-are/investment-team/", "Investment team"),
    ])
    items = "".join(f"<li>{nav_link(h, l, active)}</li>" for h, l in [
        ("/investment-criteria/", "Investment criteria"),
        ("/our-approach/", "Our approach"),
        ("/news/", "News"),
    ])
    return f"""<header class="site">
  <div class="wrap bar">
    <a class="wordmark" href="/" aria-label="{SITE}, home">Panoramic<br><small>Growth Equity</small></a>
    <button class="menu-btn" id="menuBtn" aria-expanded="false" aria-controls="mainNav">Menu</button>
    <nav class="main" id="mainNav" aria-label="Main">
      <ul>
        <li class="has-sub">
          <button aria-expanded="false" aria-controls="whoSub" id="whoBtn">Who we are</button>
          <div class="sub" id="whoSub">{sub}</div>
        </li>
        {items}
        <li><a class="cta-head" href="/apply/">Apply now</a></li>
      </ul>
    </nav>
  </div>
</header>
"""


def footer():
    return """<footer>
  <div class="wrap">
    <div class="fgrid">
      <div>
        <a class="wordmark" href="/">Panoramic<br><small>Growth Equity</small></a>
        <p style="margin-top:18px;max-width:34ch">Growth equity and debt for global small and medium-sized businesses.</p>
      </div>
      <div>
        <h4>Offices</h4>
        <ul>
          <li>Glasgow: Suite 5, The Garment Factory, 10 Montrose Street, Glasgow G1 1RE</li>
          <li>London: Office 1, 1 Coldbath Square, Farringdon, London EC1R 5HL</li>
        </ul>
      </div>
      <div>
        <h4>Contact</h4>
        <ul>
          <li><a href="tel:+441413315100">0141 331 5100</a></li>
          <li><a href="tel:+442071003715">020 7100 3715</a></li>
          <li data-cms-email hidden><a href="#"></a></li>
          <!-- REVIEW: general enquiries email is set in Admin, Site settings. The earlier address came from a third-party directory and is unverified. -->
          <li><a href="https://www.linkedin.com/company/panoramic-growth-equity/">LinkedIn</a></li>
        </ul>
      </div>
      <div>
        <h4>Site</h4>
        <ul>
          <li><a href="/who-we-are/about-us/">About us</a></li>
          <li><a href="/who-we-are/our-funds/">Our funds</a></li>
          <li><a href="/who-we-are/investment-team/">Investment team</a></li>
          <li><a href="/news/">News</a></li>
          <!-- REVIEW: legal links (privacy, cookies, terms, code of conduct, diversity and inclusion) removed until those pages are built from the firm\'s approved text. Required before launch. -->
        </ul>
      </div>
    </div>
    <div class="legal">
      <p>Panoramic Growth Equity (Fund Management) LLP is authorised and regulated by the Financial Conduct Authority.</p>
      <p>&copy; 2026 Panoramic Growth Equity (Fund Management) LLP.</p>
    </div>
  </div>
</footer>
<script src="/assets/site.js"></script>
<script type="module" src="/assets/cms.js"></script>
</body>
</html>
"""


def hero(eyebrow, h1, lead):
    return f"""<section class="page-hero" aria-labelledby="page-h">
  <div class="wrap">
    <span class="eyebrow">{eyebrow}</span>
    <h1 id="page-h">{h1}</h1>
    <p class="lead">{lead}</p>
  </div>
</section>
"""


def cta(title="We are looking for management teams with growth ambitions.",
        text="If you run or lead a global business and want to discuss your options, we would like to hear from you."):
    return f"""<section class="closing" aria-labelledby="cta-h">
  <div class="wrap reveal">
    <span class="eyebrow" style="color:#d6ece9">Get in touch</span>
    <h2 id="cta-h">{title}</h2>
    <p>{text}</p>
    <a class="btn btn-solid" href="/apply/">Apply now</a>
  </div>
</section>
"""


BAR = '<div class="concept-bar" role="note">Independent design concept prepared by Olvra Systems Ltd. This is not the live website and has not been approved by Panoramic Growth Equity.</div>\n'


def write(path, title, desc, active, body):
    bar = BAR if path == "" else ""  # concept notice shown on the home page only
    html = head(title, desc) + bar + header(active) + f'<main id="main">\n{body}</main>\n' + footer()
    out = os.path.join(path, "index.html") if path else "index.html"
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    open(out, "w", encoding="utf-8").write(html)
    print("wrote", out)


# ---------- Pages ----------
def home():
    main = open("src/home-main.html", encoding="utf-8").read()
    write("", "Panoramic Growth Equity | Global Growth Capital and Buyout Funding",
          "Panoramic Growth Equity invests £2m–£8m in privately owned global small and medium-sized businesses, through management buyouts, private floats and growth capital.",
          "/", main)


def about():
    body = hero("Who we are", "About us",
                "An equity and debt investor in global small and medium-sized businesses.") + """
<section class="band"><div class="wrap split">
  <div class="reveal prose">
    <h2 style="font-size:clamp(1.9rem,3.4vw,2.6rem);margin-bottom:24px">Founded in 2009 by three investors.</h2>
    <p class="big">Stephen Campbell, David Wilson and Malcolm Kpedekpo set up Panoramic in 2009.</p>
    <p>We invest between £2m and £8m in companies with turnover above £3m and the potential to grow, across a range of sectors.</p>
    <p>Our capital is flexible. We invest in development capital, replacement capital and management buy-ins and buyouts.</p>
    <p><a class="link" href="/investment-criteria/">Our investment criteria <span aria-hidden="true">→</span></a></p>
  </div>
  <div class="reveal">
    <dl class="kv">
      <div><dt>Founded</dt><dd>2009</dd></div>
      <div><dt>Investment size</dt><dd>£2m–£8m</dd></div>
      <div><dt>Company turnover</dt><dd>Above £3m</dd></div>
      <div><dt>Team experience</dt><dd>Over fifty years, combined</dd></div>
      <div><dt>Companies backed</dt><dd>50 since 2001, including more than 30 since 2009</dd></div>
    </dl>
    <p class="footnote">As published on the existing website. The relationship between the 2001 and 2009 figures needs client confirmation before launch.</p>
    <!-- REVIEW: confirm wording for "50 companies since 2001" vs "over 30 since 2009" with client. One third-party source gives 2008 as founding year; official site says 2009. -->
  </div>
</div></section>

<section class="band approach"><div class="wrap">
  <div class="head reveal"><span class="eyebrow">Offices</span><h2>Glasgow and London.</h2></div>
  <div class="offices reveal">
    <div><h3>Glasgow</h3><p>Suite 5, The Garment Factory<br>10 Montrose Street<br>Glasgow G1 1RE<br><a href="tel:+441413315100">0141 331 5100</a></p></div>
    <div><h3>London</h3><p>Office 1, 1 Coldbath Square<br>Farringdon<br>London EC1R 5HL<br><a href="tel:+442071003715">020 7100 3715</a></p></div>
  </div>
  <!-- REVIEW: confirm which office is the headquarters and which number is the main line. -->
</div></section>
""" + cta()
    write("who-we-are/about-us", "About us | Panoramic Growth Equity",
          "About Panoramic Growth Equity, an equity and debt investor in global small and medium-sized businesses, founded in 2009.",
          "/who-we-are/about-us/", body)


def approach():
    items = [
        ("SME specialist", "We operate exclusively in the small and medium-sized business market."),
        ("Partner owned and led", "A small, well-established team that makes decisions quickly and works without bureaucracy."),
        ("Experience", "Over two decades of investing growth equity, with more than 50 transactions completed."),
        ("Flexibility", "Unrestricted capital and a flexible approach to structuring each deal around the business."),
        ("Partnership", "Hands-on advice and assistance for the management team."),
        ("Deliverability", "A partner-led internal investment committee, backed by committed institutional capital."),
        ("Pragmatic and straightforward", "Approachable, acting with integrity and keeping to our word."),
        ("Active support", "We partner with you to grow the business, without running it day to day."),
    ]
    li = "".join(f"<li><div><h3>{t}</h3><p>{d}</p></div></li>" for t, d in items)
    body = hero("Working with us", "Our approach",
                "We invest between £2m and £8m in privately owned companies with high growth potential, across a broad range of sectors.") + f"""
<section class="band"><div class="wrap">
  <div class="head reveal prose">
    <p class="big">As entrepreneurs ourselves, we know first-hand what it takes to build a business, and we understand the challenges.</p>
  </div>
  <ol class="principles reveal">{li}</ol>
  <!-- REVIEW: official page has an empty image above the principles list; replace with approved photography. -->
</div></section>
""" + cta()
    write("our-approach", "Our approach | Panoramic Growth Equity",
          "Panoramic invests £2m–£8m in high-growth, privately owned global SMEs. A partner-led team that supports management without running the business day to day.",
          "/our-approach/", body)


def criteria():
    yes = ["Global companies with historic EBITDA of at least £50k", "An investment need of £2m–£8m",
           "MBOs, MBIs, EBOs and BIMBOs", "Minority or majority stakes",
           "Cash out and equity release for business owners", "Secondary purchases", "Any sector",
           "Management teams focused on an exit", "Replacement capital for retiring shareholders"]
    no = ["Listed companies and public-to-privates", "Turnarounds", "Lifestyle businesses", "Start-ups"]
    y = "".join(f"<li>{i}</li>" for i in yes)
    n = "".join(f"<li>{i}</li>" for i in no)
    body = hero("Investment criteria", "What we invest in, and what we don’t.",
                "Clear parameters, so owners and advisers can see quickly whether we are the right partner.") + f"""
<section class="band"><div class="wrap">
  <dl class="kv reveal" style="margin-bottom:72px">
    <div><dt>Investment need</dt><dd>£2m–£8m</dd></div>
    <div><dt>Historic EBITDA</dt><dd>At least £50k</dd></div>
    <div><dt>Company turnover</dt><dd>Above £3m</dd></div>
    <div><dt>Location</dt><dd>Global companies</dd></div>
  </dl>
  <!-- REVIEW: minimum historic EBITDA shown as £50k on instruction from the client via Olvra. The current official site states £500k. Get written confirmation and compliance sign-off before this goes live, and update the live criteria at the same time. Also confirm the £3m turnover and £2m–£8m investment size still apply alongside a £50k EBITDA floor. Homepage also mentions revenues of £3m–£20m; the criteria page gives no upper limit. Confirm whether a revenue cap applies before showing one. -->
  <div class="cols reveal">
    <div><h2>What we invest in</h2><ul>{y}</ul></div>
    <div class="no"><h2>What we don’t invest in</h2><ul>{n}</ul></div>
  </div>
</div></section>
""" + cta("Ready to unlock your business potential?", "Get in touch to start a conversation about your plans.")
    write("investment-criteria", "Investment criteria | Panoramic Growth Equity",
          "Panoramic’s investment criteria: global companies with at least £50k EBITDA, seeking £2m–£8m, in any sector. See what we do and do not invest in.",
          "/investment-criteria/", body)


def funds():
    rows = [
        ("Panoramic Enterprise Capital Fund 1", "Closed March 2010", "£34m",
         "Oversubscribed. Could provide up to £3.5m to global SMEs seeking growth capital. Invested in 9 businesses and has achieved a number of exits. Raised with the support of the Enterprise Capital Funds programme, run by the British Business Bank."),
        ("Panoramic Growth Fund 2", "Closed April 2016", "£65m",
         "Oversubscribed, and all Fund 1 investors reinvested. Could provide up to £5m to global SMEs seeking growth capital. Mainly institutional capital, with the flexibility to invest in development capital, replacement capital and management buy-ins and buyouts."),
        ("Panoramic SME Fund 3", "First close March 2023, final close July 2023", "£100m",
         "Oversubscribed, with existing investors from Funds 1 and 2 continuing to back Panoramic. Can provide £2m–£8m to global SMEs, across development capital, replacement capital and management buy-ins and buyouts."),
    ]
    r = "".join(f"""<article class="fund reveal">
  <div><h3>{n}</h3></div>
  <div><span class="lbl">Close</span><span class="val" style="font-size:1.05rem">{c}</span></div>
  <div><span class="lbl">Fund size</span><span class="val">{s}</span></div>
  <p>{d}</p></article>""" for n, c, s, d in rows)
    body = hero("Who we are", "Our funds",
                "Three funds, each backed by institutional capital and a growing base of repeat investors.") + f"""
<section class="band"><div class="wrap">
  <div style="border-bottom:1px solid var(--rule)">{r}</div>
  <p class="footnote">Fund sizes and dates as published on the existing website. Third-party sources report different total assets under management; the client should confirm whether a combined figure is shown.</p>
  <!-- REVIEW: official site gives July 2023 for the Fund 3 final close; some press reports say August 2023. Confirm. No total AUM figure is shown because none is published on the official site. -->
</div></section>
""" + cta("Calling ambitious businesses.", "We are looking for inspiring management teams to work with on their growth ambitions.")
    write("who-we-are/our-funds", "Our funds | Panoramic Growth Equity",
          "Panoramic’s three funds: Enterprise Capital Fund 1 (£34m), Growth Fund 2 (£65m) and SME Fund 3 (£100m), investing in global SMEs.",
          "/who-we-are/our-funds/", body)


def team():
    groups = [
        ("Partners", [("Stephen Campbell", "Investment Partner"), ("David Wilson", "Investment Partner"),
                      ("Malcolm Kpedekpo", "Investment Partner"), ("David Atkinson", "Investment Partner")]),
        ("Investment team", [("Jake Wilson", "Senior Investment Manager"), ("Katie Ford", "Senior Investment Manager"),
                             ("Sam Straughan", "Senior Investment Manager"), ("Paul Lavery", "Investment Manager")]),
        ("Office", [("Janette Thorburn", "Office Manager")]),
    ]

    def initials(n):
        p = n.split()
        return p[0][0] + p[-1][0]

    out = ""
    for g, people in groups:
        cards = "".join(f"""<article class="member reveal">
  <div class="avatar" role="img" aria-label="Photograph of {n} to be supplied">{initials(n)}</div>
  <h3>{n}</h3><p>{r}</p></article>""" for n, r in people)
        out += f'<h2 class="team-head">{g}</h2><div class="team-grid">{cards}</div>'
    body = hero("Who we are", "Investment team",
                "A small, partner-led team, working with management teams from first meeting to completion.") + f"""
<section class="band"><div class="wrap">
<div id="teamDynamic">{out}</div>
<!-- REVIEW: names and titles taken from the official team page card text. Confirm: David Atkinson (page URL says Investment Director), Sam Straughan (link text says Investment Manager), spelling of Thorburn (URL uses Thornburn). Photographs, consent and biographies to be supplied; initials are placeholders. Individual profile pages are not built until approved biographies are provided. -->
</div></section>
""" + cta("Meet the team over a conversation.", "Tell us about your business, and we will tell you whether we can help.")
    write("who-we-are/investment-team", "Investment team | Panoramic Growth Equity",
          "Meet the Panoramic Growth Equity investment team: partners and investment managers working with global SME management teams.",
          "/who-we-are/investment-team/", body)


def news():
    live = "https://pgequity.com/"
    arts = [
        ("2024-11-26", "26 November 2024", "exit", "Exit", "Panoramic successfully exits Hooke Highways",
         "panoramic-successfully-exits-hooke-highways/"),
        ("2024-09-04", "4 September 2024", "mbo", "Management buyout", "Panoramic backs Millercare MBO to drive expansion",
         "panoramic-backs-millercare-management-buy-out-to-drive-expansion-in-northwest-england/"),
        ("2024-08-28", "28 August 2024", "mbo", "Management buyout", "Panoramic supports MBO of full-service exhibition contractor",
         "panoramic-supports-mbo-of-full-service-exhibition-contractor/"),
    ]
    d0, t0, c0, g0, h0, u0 = arts[0]
    feature = f'''<a class="news-feature reveal" href="{live}{u0}" data-cat="{c0}" rel="noopener">
  <time datetime="{d0}">{t0}</time><br><span class="tag">{g0}</span>
  <h2>{h0}</h2><span class="go">Read the original article <span aria-hidden="true">→</span></span></a>'''
    rows = "".join(f'''<a class="news-item reveal" href="{live}{u}" data-cat="{c}" rel="noopener">
  <time datetime="{d}">{t}</time><div><h3>{h}</h3><span class="tag">{g}</span></div><span class="arrow" aria-hidden="true">→</span></a>''' for d, t, c, g, h, u in arts[1:])
    body = hero("News", "News and insights", "Recent transactions and announcements from the team.") + f'''
<section class="band"><div class="wrap">
  <div id="newsTools"><div class="chips" role="group" aria-label="Filter articles">
    <button class="chip" data-filter="all" aria-pressed="true">All</button>
    <button class="chip" data-filter="exit" aria-pressed="false">Exits</button>
    <button class="chip" data-filter="mbo" aria-pressed="false">Management buyouts</button>
  </div>
  <p class="status" id="newsStatus" role="status" aria-live="polite">Showing 3 articles</p></div>
  <div id="newsDynamic">{feature}
  <div class="news-list">{rows}</div></div>
  <!-- REVIEW: only the three headlines and dates published on the official homepage are used. Article text, images and the full archive must be supplied or approved by the client. Headline wording differs between the homepage heading and the URL slug for Millercare ("management buy-out ... northwest England"); confirm preferred wording. Entries currently link to the original articles on the existing site. Existing article URLs must be kept or redirected at migration. Categories are inferred from the headlines. -->
</div></section>
''' + cta("Have a business in mind?", "Talk to the team about how we could support your plans.")
    write("news", "News and insights | Panoramic Growth Equity",
          "Recent news from Panoramic Growth Equity, including management buyouts and exits.",
          "/news/", body)


def contact():
    gl = "https://www.google.com/maps/search/?api=1&query=Suite+5+The+Garment+Factory+10+Montrose+Street+Glasgow+G1+1RE"
    lo = "https://www.google.com/maps/search/?api=1&query=Office+1+1+Coldbath+Square+Farringdon+London+EC1R+5HL"
    field = lambda i, label, extra="", tag="input": (
        f'<div class="field"><label for="{i}">{label} <span class="req">(required)</span></label>'
        + (f'<textarea id="{i}" name="{i}" rows="6" required aria-describedby="{i}-err"></textarea>' if tag == "textarea"
           else f'<input id="{i}" name="{i}" {extra} required aria-describedby="{i}-err">')
        + f'<p class="err" id="{i}-err" hidden></p></div>')
    body = hero("Apply now", "Get in touch",
                "Tell us about your business and what you are looking to achieve.") + f"""
<section class="band"><div class="wrap split">
  <div class="reveal">
    <div class="offices" style="grid-template-columns:1fr">
      <div><h2 style="font-size:1.6rem;margin-bottom:10px">Glasgow</h2>
        <p>Suite 5, The Garment Factory<br>10 Montrose Street<br>Glasgow G1 1RE<br>
        <a href="tel:+441413315100">0141 331 5100</a><br><a class="link" href="{gl}" rel="noopener">Get directions <span aria-hidden="true">→</span></a></p></div>
      <div><h2 style="font-size:1.6rem;margin-bottom:10px">London</h2>
        <p>Office 1, 1 Coldbath Square<br>Farringdon<br>London EC1R 5HL<br>
        <a href="tel:+442071003715">020 7100 3715</a><br><a class="link" href="{lo}" rel="noopener">Get directions <span aria-hidden="true">→</span></a></p></div>
    </div>
    <p data-cms-email hidden><strong>Email:</strong> <a href="#"></a></p>
    <!-- REVIEW: confirm which office is the headquarters and the main line. Email is set in Admin, Site settings. -->
  </div>
  <form id="contactForm" class="reveal" name="contact" method="POST" action="/.netlify/functions/contact" novalidate>
    <h2 style="font-size:1.6rem;margin-bottom:24px">Send us a message</h2>
    <p class="hp" aria-hidden="true"><label>Leave this field empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
    {field("name", "Name", 'autocomplete="name"')}
    {field("email", "Email", 'type="email" autocomplete="email"')}
    {field("phone", "Phone", 'type="tel" autocomplete="tel"')}
    {field("message", "Message", tag="textarea")}
    <label class="check"><input type="checkbox" name="updates"> I would like to receive news and updates.</label>
    <div class="field">
      <label class="check"><input type="checkbox" id="consent" name="consent" required aria-describedby="consent-err">
      I consent to Panoramic Growth Equity (Fund Management) LLP using my name, email address and phone number to contact me about my enquiry. <span class="req">(required)</span></label>
      <p class="err" id="consent-err" hidden></p>
    </div>
    <p class="err" id="formStatus" role="alert" hidden></p>
    <button class="btn btn-solid" type="submit">Send message</button>
    <!-- REVIEW: submissions go to a Netlify Function that saves the enquiry and sends emails through Brevo (keys held in Netlify environment variables). Client must approve this method, data retention and the privacy notice naming Brevo, Netlify and Google Firebase as processors. Consent wording is a placeholder: replace with the firm's approved text. The live form also asks for phone while its consent wording mentions only name and email; confirm. Bot protection is a honeypot; the live site uses a "not a robot" check. -->
  </form>
</div></section>

<section class="band approach" aria-labelledby="complaints-h"><div class="wrap prose">
  <h2 id="complaints-h" style="font-size:1.8rem;margin-bottom:18px">Complaints</h2>
  <p>If you are dissatisfied with any aspect of our service, please tell us so that we can address your concerns promptly.</p>
  <p>If you feel we have not resolved your complaint satisfactorily, you may refer it to the Financial Ombudsman Service, an independent body that arbitrates on complaints about financial products and services. A complaint must be referred within six months of the date of our final response.</p>
  <p>Financial Ombudsman Service, Exchange Tower, Harbour Exchange Square, London E14 9SR.<br>
  Freephone <a href="tel:08000234567">0800 023 4567</a> or <a href="tel:03001239123">0300 123 9123</a>.<br>
  <a class="link" href="https://www.financial-ombudsman.org.uk" rel="noopener">financial-ombudsman.org.uk <span aria-hidden="true">→</span></a></p>
  <!-- REVIEW: wording is a paraphrase. Compliance must supply or approve the final complaints text. Verify the Ombudsman details against its website before launch. -->
</div></section>
"""
    write("apply", "Apply now | Panoramic Growth Equity",
          "Apply to Panoramic Growth Equity, or send us a message about your business from our Glasgow or London office.",
          "/apply/", body)


def thanks():
    body = hero("Apply now", "Thank you", "Your message has been sent.") + """
<section class="band"><div class="wrap prose">
  <p class="big">We have received your enquiry.</p>
  <p>You should receive a confirmation email shortly. Please wait for feedback from our team.</p>
  <!-- REVIEW: client to approve the confirmation wording and any response-time statement. -->
  <p><a class="link" href="/">Back to the homepage <span aria-hidden="true">→</span></a></p>
</div></section>
"""
    write("apply/thanks", "Thank you | Panoramic Growth Equity", "Your message has been sent.", "/apply/", body)


def article():
    body = hero("News", "Article", "") + """
<section class="band"><div class="wrap prose" id="articleRoot"><p>Loading…</p></div></section>
"""
    write("news/article", "Article | Panoramic Growth Equity", "News from Panoramic Growth Equity.", "/news/", body)


if __name__ == "__main__":
    home(); about(); approach(); criteria(); funds(); team(); news(); contact(); thanks(); article()
