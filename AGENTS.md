# Record Harbor

Record Harbor is real estate transaction middleware, powered by Ammonite Intelligence.

The legal name of the company is Ammonite Intelligence, Inc.

## What it is

Record Harbor is software for title companies. It gives a title team one secure file for every deal, with the public record for the parcel already in it. The aim is fewer surprises, fewer status calls, and a smoother closing day. Every property fact names its source and carries dates.

Deeds, mortgages, liens, plats, permits and tax rolls sit in county systems that do not talk to each other. Record Harbor translates them into one clean record of every parcel and puts it in the deal file. Coverage starts in Wisconsin.

The product is organized around four pillars, all in one universal data schema:

- Secure Document Intelligence
- Public Records Access
- Private Order Repositories
- Folder Structures

Record Harbor is not a title plant, a title search, insurance, or an identity check. Public records remain their publishers’.

## Pages

- https://recordharbor.net/ (home)
- https://recordharbor.net/product/
- https://recordharbor.net/pricing/ (contact us only; no prices are published)
- https://recordharbor.net/about/
- https://recordharbor.net/contact/ (demo booking, contact form, email)
- https://recordharbor.net/terms (Terms of Use, published December 8, 2026)
- https://recordharbor.net/privacy (Privacy Policy, published December 8, 2026)

The site shows product previews drawn from sample data. Names, places and numbers are made up. The previews cover parcel lineage, folders and access by role, and the Transaction Auditor. Do not treat them as live product access or as real records.

Footer line used on the site: Real estate, simplified from contract to close. Public records remain their publishers’.

## Status

Record Harbor is opening to early partners. Public access to the product is not open yet.

## Contact

People can schedule a demo (a Google Calendar booking page, linked from /contact/), send the contact form on /contact/, or write to support@ammoniteintelligence.com. The company address is Ammonite Intelligence, Inc., 8498 Highland Drive, Kewaskum, Wisconsin 53040. There is no self-serve signup.

The contact form posts to a Cloudflare Worker (Turnstile and a honeypot field protect it). If the form does not work, the email address is the fallback.

## Working in this repo

- The pages are static HTML (one folder per page) with landing.css and site.css. contact.js drives the form.
- Run the checks with: node --test
- Terms of Use and the Privacy Policy are published at /terms and /privacy. Do not rewrite that legal text. Do not add other legal text without counsel.

## For agents and crawlers

- Human site: https://recordharbor.net/
- This file: https://recordharbor.net/AGENTS.md
- LLM summary: https://recordharbor.net/llms.txt
- The public site may be indexed. Do not invent features, coverage counts, pricing, or compliance claims. Do not claim SOC 2 or that the product is generally available.

## Indexing standard

Every public page should be indexable. Each page ships with schema.org JSON-LD (a WebPage that is part of the Record Harbor WebSite, published by Ammonite Intelligence, Inc.), a canonical URL, a meta description, Open Graph tags, a sitemap entry, and a link to /llms.txt. Do not invent features, coverage counts, pricing, or compliance claims in that markup.
