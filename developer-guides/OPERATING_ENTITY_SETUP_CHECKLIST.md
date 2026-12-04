# Operating Entity Setup & Store Organization Checklist

**Purpose:** Step-by-step roadmap for forming an **Operating Entity** (for example, *Elderglen Interactive LLC*) so you can publish builds on Google Play Console, Apple App Store, and Chrome Web Store as an **Organization** rather than under your personal legal name, personal address, or personal email.

> *Informational guide only — verify specific state/country filing and tax rules with a licensed attorney or CPA in your jurisdiction.*

---

## Phase 1: Choose & Form the Legal Entity

- [ ] **Select Entity Structure:** For most solo or small indie studios in the US, a **Single-Member or Multi-Member LLC** provides personal liability separation and clean intellectual property ownership (other regions have equivalents like UK Ltd, Canada Inc, etc.).
- [ ] **Name Availability & Trademark Check:** Search your state's Secretary of State business registry AND the USPTO TESS database (plus domain & store availability) to ensure *Elderglen Interactive LLC* (or your chosen studio name) does not conflict with existing companies.
- [ ] **Appoint a Privacy-Protecting Registered Agent:** Use a commercial Registered Agent service in your formation state so the Registered Agent's business address appears on public state corporate filings instead of your personal home address.
- [ ] **File Articles of Organization:** Submit formation documents with your Secretary of State and download your **certified / stamped Articles of Organization** PDF (required later for Google Play & Apple verification).
- [ ] **Sign an Operating Agreement:** Draft and sign an LLC Operating Agreement establishing ownership percentages, IP assignment (confirming the entity owns the game code, art, trademarks, and domain), and banking authority.

---

## Phase 2: Federal Tax ID (EIN) & Dedicated Business Banking

- [ ] **Obtain an IRS EIN (Free & Instant Online):** Apply directly on IRS.gov (`Form SS-4`) once your LLC is approved by your state, and save your official **CP 575 / EIN Confirmation Letter PDF** (required by Google Play, Apple, and business banks).
- [ ] **Open a Dedicated Business Bank Account:** Never mix personal funds with studio payouts. Bring your Articles of Organization, EIN Confirmation Letter, Operating Agreement, and photo ID to open a business checking account in the exact legal name of your entity.
- [ ] **Configure State Sales/Franchise Tax Registrations:** Calendar annual state report deadlines and franchise fees so your entity stays in **Good Standing** (loss of good standing can pause store payouts).

---

## Phase 3: Official Domain, Email & Privacy Hygiene

- [ ] **Register a Dedicated Studio Domain:** Purchase a domain owned by the entity with **WHOIS Privacy Protection** enabled.
- [ ] **Create Role-Based Contact Addresses:** Set up forwarding/mailboxes that do not contain your personal name (`support@yourstudio-domain`, `legal@yourstudio-domain`, `privacy@yourstudio-domain`). Never use a personal `@gmail.com` on public store listings or legal documents.
- [ ] **Verify Domain Ownership in Google Search Console:** Add your studio website property via DNS TXT record under your studio's Google account — Google Play requires matching domain/organization identity during verification.
- [ ] **Update App Store & Legal Documents:** List the Operating Entity legal name and studio domain across `LICENSE`, `PRIVACY_POLICY.md`, `TERMS_OF_SERVICE.md`, and Google Play Developer Profile.

---

## Phase 4: Obtain Your D-U-N-S Number (Required for Google & Apple)

- [ ] **Search Existing Records:** Check the Dun & Bradstreet (D&B) lookup tool using your exact registered business name and address to avoid creating duplicates.
- [ ] **Request a Free Developer D-U-N-S Number:** Use Apple's or Google's free expedited D-U-N-S request portal (typically issued free in 5–14 business days; paid expedited fees are optional).
- [ ] **Verify Exact Data Alignment:** Ensure the legal business name, capitalization, punctuation (`LLC` vs `L.L.C.`), phone number, and street address on your **D&B D-U-N-S profile**, **Articles of Organization**, **IRS EIN letter**, and **Google Play Console** match **character-for-character** before submitting verification!

---

## Phase 5: Enroll as a Google Play Organization

- [ ] **Create Dedicated Google Account for the Studio:** Use an organization-managed Google Workspace or studio email rather than a personal account.
- [ ] **Select "Organization" Account Type in Play Console:** Choose **Organization** during registration (this keeps your personal home address off the store if using a commercial office/mail address + entity details, and exempts you from the personal-account 14-day closed tester quota).
- [ ] **Complete DUNS & Document Verification:**
  - Enter your 9-digit **D-U-N-S Number**.
  - Upload Articles of Organization + IRS EIN confirmation (or bank statement matching entity name/address).
  - Authorized representative submits government ID verification.
- [ ] **Configure Google Payments Profile:** Set up an **Organization Payments Profile** linked to your business checking account and verify test micro-deposits.

---

## Phase 6: Enroll Apple Developer & Chrome Web Store (Optional Multi-Store)

- [ ] **Apple Developer Program (Organization):**
  - Enroll using an Apple ID linked to your studio domain, selecting **Company / Organization** and entering your **D-U-N-S Number**.
  - Complete Apple's verification phone call confirming the signer has legal authority to bind the entity.
  - Allows shipping signed `.ipa` builds on App Store Connect or TestFlight alongside direct website/AltStore packages.
- [ ] **Chrome Web Store Organization Publisher:** Register with the same studio Google account and link your verified studio domain if publishing a Chrome wrapper/PWA entry.

---

## Phase 7: Ongoing Legal, IP & Insurance Protection

- [ ] **Separate Public vs Outside-Store Builds:** Host the PG-13 edition on Google Play / App Store and restrict the 18+ Frontier APK solely to your controlled web download endpoint with statutory age gating.
- [ ] **Business & Cyber Liability Insurance:** Once player traffic or revenue scales, review Commercial General Liability (CGL) + Media/IP & Cyber Liability coverage tailored for online multiplayer games (`LEGAL_AND_INSURANCE_GUIDE.md`).
- [ ] **Keep Annual Filings Current:** Maintain annual state entity renewals, domain auto-renew, Privacy Policy annual review dates, and Secret/Pepper rotation schedules (`PRIVACY_PEPPER`).
