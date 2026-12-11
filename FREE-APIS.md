# Free API — kandidáti pre Fakturio

Zoznam free API **bez API kľúča**, ktoré dávajú zmysel pre SK/CZ fakturačnú appku.
Služby s ApiKey / tokenom (Resend, Brevo, …) zatiaľ nepoužívame. **FIO Banka** je voliteľná — stačí uložiť token v bankových nastaveniach firmy.

## Už napojené (bez kľúča)

| API | Účel | Stav |
|---|---|---|
| [ARES](https://ares.gov.cz/stranky/vyvojar-info) | Lookup CZ firiem podľa IČO | ✅ |
| [ARES VR](https://ares.gov.cz/ekonomicke-subjekty-v-be/rest/) | Statutári / prokura / imanie | ✅ tlačidlo (CZ) |
| [RPO](https://rpo.minv.sk/rpo-api-doc.html) | Lookup SK firiem podľa IČO | ✅ |
| [Subjekt.sk](https://api.subjekt.sk/) | DIČ / IČ DPH + FS DPH platiteľ | ✅ enrich + `FS DPH` tlačidlo |
| [ORSF](https://orsf.sk/en/api) | SK search + detail (prefer pred RPO) | ✅ typeahead + lookup |
| [VIES](https://ec.europa.eu/taxation_customs/vies/) | Overenie IČ DPH v EÚ | ✅ tlačidlo pri IČ DPH |
| [Frankfurter](https://api.frankfurter.dev/) (ECB) | Kurzy + historický kurz k dátumu | ✅ hint na faktúre (`?date=`) |
| [ČNB](https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/) | Denné CZK kurzy | ✅ preferované pre CZK páry |
| [NBS](https://nbs.sk/statisticke-udaje/kurzovy-listok/denny-kurzovy-listok-ecb/) | Denný ECB list (CSV) | ✅ preferované pre EUR base |
| [ECB eurofxref](https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml) | Denný XML kurzový list (EUR) | ✅ fallback po NBS |
| [ORSR Open Data](https://sluzby.orsr.sk/) | Výpis / dokumenty zo zbierky | ✅ tlačidlo pri IČO |
| IBAN (lokálne SK/CZ + [openiban](https://openiban.com/)) | Banka / BIC z IBAN | ✅ blur + tlačidlo |
| [RÚIAN](https://ags.cuzk.gov.cz/) (ČÚZK) | CZ adresa — geocode | ✅ prefer pred Nominatim |
| [Nominatim](https://nominatim.openstreetmap.org/) (OSM) | SK/CZ adresa + PSČ | ✅ `nominatim-sk` / `nominatim-cz` |
| [ADISREG](https://adisspr.mfcr.cz/pmd/dokumentace/webove-sluzby-spolehlivost-platcu) | CZ nespolehlivý plátca DPH + účty | ✅ SOAP + tlačidlo (CZ) |
| [ISIR CUZK WS](https://eisir.justice.cz/dalsi-sluzby/) | CZ insolvenčný rejstřík podľa IČO | ✅ SOAP + tlačidlo (CZ) |
| [RegisterUZ / RÚZ](https://registeruz.sk/cruz-public/home/api) | SK účtovné jednotky + závierky | ✅ REST + tlačidlo (SK) |
| SK/CZ kalendár (lokálne) | Pracovný deň / sviatky | ✅ tlačidlo pri splatnosti |
| Platobné QR (lokálne) | SK Pay by Square + CZ SPD/SPAYD, EPC fallback | ✅ PDF QR |
| [RPVS](https://rpvs.gov.sk/opendatav2/swagger) | SK partneri verejného sektora + KUV | ✅ tlačidlo (SK) |
| [Registr smluv](https://smlouvy.gov.cz/) | CZ verejné zmluvy podľa IČO | ✅ tlačidlo (CZ) |
| [GLEIF LEI](https://www.gleif.org/en/lei-data/gleif-api/) | Globálny LEI podľa IČO / LEI kódu | ✅ tlačidlo |
| [OpenSanctions](https://www.opensanctions.org/docs/api/) | Sankčný screening | ✅ soft-fail (verejné API môže vyžadovať kľúč) |
| SK Obchodný vestník (HTML) | Verejný výpis SK firiem | ✅ soft-fail stub |
| [REST Countries](https://restcountries.com/) | Zoznam krajín | ✅ cache 7d |
| E-mail typo hint (lokálne) | Bežné preklepy domén | ✅ customer form |
| [Peppol directory](https://directory.peppol.eu/) | E-invoice účastník (stub) | ✅ soft-fail |
| ISDOC 6.0.1 (lokálne) | XML export faktúry | ✅ `GET /api/invoices/{id}/isdoc` |
| NBS / ČNB bank codes (lokálne JSON) | SK/CZ kód → BIC / názov | ✅ `bank-code`, `bank-codes` + IBAN local |
| [VATcomply](https://www.vatcomply.com/) | TEDB DPH sadzby, IBAN fallback, geolocate | ✅ `vat-rates`, `geolocate`, IBAN enrich |
| MF SR eInvoice | Verejné UBL/D16B metadáta | ✅ `einvoice` (soft-fail) |
| CZ Justice / OR odkazy | Deep-link výpis podľa IČO | ✅ `cz-justice-pdf` |
| data.gov.sk / data.gov.cz | CKAN package_search | ✅ `open-data` |
| open.er-api.com | FX fallback po ECB/NBS/Frankfurter | ✅ CompositeFx `open-er-api` |
| AT/HU/PL sviatky (lokálne) | Business-day splatnosť B2B | ✅ `business-day` country AT\|HU\|PL |
| Gravatar / Libravatar | Avatar URL z e-mailu | ✅ `avatar` |
| [HIBP range](https://haveibeenpwned.com/API/v3#PwnedPasswords) | Soft check hesla (k-anonymity) | ✅ `POST password-check` |

## E-mail (voliteľné — ApiKey / SMTP)

| Provider | Konfigurácia |
|---|---|
| Virtual | `Email:Provider=Virtual` — len log + audit `EmailSent` (dev default) |
| SMTP | `Email:Provider=Smtp` + `Smtp:Host/Port/Username/Password` + `FromAddress` |
| Resend | `Email:Provider=Resend` + `Resend:ApiKey` + `FromAddress` |

- `GET /api/emails/status` — či je provider pripravený
- `POST /api/emails/test` — skúšobný e-mail
- `POST /api/invoices/{id}/email` — odoslanie dokladu (PDF + voliteľný public link)
- Upomienky: ak `NotificationPreferences.EmailEnabled`, job pošle e-mail zákazníkovi

## Neskôr (vyžadujú kľúč / token — mimo scope)

| API | Prečo nie teraz |
|---|---|
| Brevo / SendGrid | Alternatíva k Resend — zatiaľ nepoužívame |
| FIO Banka API | ✅ voliteľné — token v nastaveniach firmy (`HasFioBankToken`) |
| [Companies House](https://developer.company-information.service.gov.uk/) | Vyžaduje API kľúč (UK) |
| FinStat | platené |
| SendGrid / Abstract / IPinfo | ApiKey / free-tier s kľúčom |
| FS OpenData API | ApiKey |
| CEE (exekúcie CZ) | platené |
| [data.europa.eu](https://data.europa.eu/) | Voliteľný thin search — zatiaľ doc-only |

## Cloudflare Turnstile (voliteľné)

- `Turnstile:Enabled` + `SiteKey` + `Secret` v `appsettings`.
- Dev: `Enabled: false` v `appsettings.Development.json`.
- FE: widget na registrácii ak je `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.

## Endpointy v appke

- `GET /api/registry/{country}/{ico}` — ARES / ORSF→RPO
- `GET /api/registry/search?q=` — ORSF fulltext (SK)
- `GET /api/registry/vies?vat=` — VIES
- `GET /api/fx/rates?base=EUR&symbols=CZK,USD&date=yyyy-MM-dd` — ČNB (CZK) / NBS (EUR) / ECB / Frankfurter
- `GET /api/integrations/iban?iban=` — banka / BIC
- `GET /api/integrations/fs-vat/{ico}` — FS SK DPH platiteľ
- `GET /api/integrations/address?q=&country=SK` — RÚIAN (CZ) / Nominatim
- `GET /api/integrations/cz-address?q=` — CZ RÚIAN → Nominatim
- `GET /api/integrations/sk-address?q=` — Nominatim SK (`nominatim-sk`)
- `GET /api/integrations/orsr/{ico}` — ORSR výpis + dokumenty
- `GET /api/integrations/adisreg/{dic}` — CZ nespolehlivý plátca + účty
- `GET /api/integrations/isir?ico=` — ISIR insolvenčné konania
- `GET /api/integrations/register-uz?ico=` — RegisterUZ účtovná jednotka
- `GET /api/integrations/register-uz/statements?ico=` — posledné závierky
- `GET /api/integrations/ares-vr/{ico}` — ARES VR statutári
- `GET /api/integrations/postal?code=&country=SK[&city=]` — PSČ validácia SK/CZ
- `GET /api/integrations/business-day?from=&addDays=&country=SK` — pracovný deň
- `GET /api/integrations/rpvs?ico=` — RPVS zápis + koneční užívatelia výhod
- `GET /api/integrations/registr-smluv?ico=` — počet + posledné CZ zmluvy
- `GET /api/integrations/lei?ico=&jurisdiction=SK|CZ` — GLEIF LEI podľa IČO
- `GET /api/integrations/lei/{lei}` — GLEIF LEI podľa kódu
- `GET /api/integrations/sanctions?q=` — OpenSanctions
- `GET /api/integrations/obchodny-vestnik?ico=` — SK OV (soft)
- `GET /api/integrations/countries` — REST Countries (cached)
- `GET /api/integrations/email-typo?email=` — doménový preklep
- `GET /api/integrations/peppol?ico=` — Peppol directory (stub)
- `GET /api/integrations/bank-code?code=&country=` — NBS/ČNB kód → banka/BIC
- `GET /api/integrations/bank-codes?country=` — celý lokálny číselník
- `GET /api/integrations/vat-rates?country=` — EU TEDB sadzby (VATcomply)
- `GET /api/integrations/geolocate?ip=` — krajina podľa IP (VATcomply)
- `GET /api/integrations/einvoice?ico=` — MF SR eInvoice public list
- `POST /api/integrations/einvoice/send` — MF authenticated UBL submit
- `POST /api/integrations/einvoice/cancel` — MF storno via credit-note UBL
- `POST /api/integrations/einvoice/inbox/sync` — sync received MF invoices
- `POST /api/integrations/edeliveries/{id}/refresh` — refresh delivery status
- `GET /api/company/einvoice` / `PUT /api/company/einvoice` — MF/Peppol credentials
- `GET /api/integrations/cz-justice-pdf?ico=` — CZ Justice / OR deep-linky
- `GET /api/integrations/open-data?q=&country=` — data.gov.sk/cz search
- `GET /api/integrations/avatar?email=` — Gravatar + Libravatar URL
- `POST /api/integrations/password-check` — HIBP range (body `{ password }`)
- `GET|POST /api/payments/import/fio/preview?from=&to=` — náhľad párovania platieb z FIO (vyžaduje token)
- `GET /api/invoices/{id}/isdoc` — ISDOC 6.0.1 XML export
- `GET /api/invoices/{id}/ubl` — UBL 2.1 XML export
- `GET /api/invoices/{id}/ubl/validate` — structural EN16931 / B2G checks
- `GET /api/invoices/{id}/edeliveries` — e-delivery history

## E-invoice readiness

- **ISDOC** + **UBL 2.1** (EN16931 / Peppol BIS) export: `GET /api/invoices/{id}/isdoc|ubl`.
- **MF SR Súkromná zóna**: `PUT /api/company/einvoice` (User ID + RSA PEM), `POST /api/integrations/einvoice/send` (UBL), `POST …/einvoice/cancel` (dobropis), `POST …/einvoice/inbox/sync`, história `GET /api/invoices/{id}/edeliveries`.
- **Peppol**: directory lookup + send (UBL) cez `Peppol:AccessPointBaseUrl` (AS4 delegované na AP); `participantId` z zákazníka / requestu.
- B2G hinty: `Customer.IsPublicSector` + názvová heuristika pri validácii UBL.

## Banking scaffold

- `IBankPaymentImport` — spoločné rozhranie pre import platieb.
- `FioBankService` implementuje `IBankPaymentImport` (`ProviderKey=fio`).
- `Psd2SandboxPaymentImport` — prázdna implementácia, `Banking:Psd2Sandbox:Enabled=false`.

## Poznámky

- Registry / integrácie volať len zo servera, soft-fail pri výpadku.
- Nominatim: max ~1 req/s, User-Agent povinný, výsledok v pamäťovej cache.
- FX priorita: ČNB (CZK) → NBS (EUR base) → ECB daily XML → Frankfurter fill-in.
- CZ adresa: RÚIAN → Nominatim fallback.
- Pay by Square: LZMA (`LZMA-SDK` NuGet), EPC fallback pre SK/CZ ak generovanie zlyhá.
- ADISREG / ISIR: SOAP cez named HttpClient, soft-fail pri odstávke.
- Licencie: ORSF CC-BY 4.0, RPO/ARES = podmienky MV/ČR, ECB/ČNB/NBS kurzy voľné, OSM ODbL, RÚZ / ADISREG / ISIR / RPVS / Registr smluv = oficiálne open služby štátu, GLEIF LEI voľné na použitie.
- Registr smluv nemá verejné JSON API — parsuje sa verejný HTML výsledok (`party_idnum`), soft-fail pri zmene layoutu.
- OpenSanctions / Peppol / Obchodný vestník môžu vrátiť prázdny výsledok bez chyby (zámerný soft-fail).