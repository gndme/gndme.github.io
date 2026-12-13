# Changelog

All notable changes to the `gndme.github.io` repository will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.1.0] - 2026-12-13

### Changed
- Redesigned the site into an **Architectural Product Studio** light theme (`#F8F7F4` warm paper, `#141413` ink, 12-column `1160px` grid, `Plus Jakarta Sans` + `Inter` + `JetBrains Mono`).
- Rebuilt `pages/index.html` around a 12-column split hero, large 2×2 framed case-study screenshot showcase, 4-column brands grid, and 2-column writing strip.
- Updated `assets/favicon.svg` and light-theme contrast across all case-study and journal components (`styles/style.css?v=7.0.0`).

---

## [1.0.1] - 2026-12-13

### Fixed
- Removed all unverified legacy metrics, percentages, timings, and street-level shop details from the FIXORY Lab, TUCTAC Studio, and TÂN THANH DUNG case studies and the queue-first journal essay.
- Removed the two outdated `Note excerpt` placeholders from `pages/journal.html` so only full published essays remain.

---

## [1.0.0] - 2026-12-13

### First Public Stable Release
- Redesigned the portfolio to a calm, monochrome **Minimalist Engineer Index** (`#0A0A0A`, `820px` focused column, `Inter` + `JetBrains Mono`) and unified all hub, brand, and journal pages.
- Added `/404.html`, `/llms.txt`, and a branded `1200×630` Open Graph preview image (`assets/images/og-gndme.png`) across all pages.
- Published verified, privacy-sanitized 2026 profiles for **FIXORY Lab**, **TUCTAC Studio**, **Arsvix Robotics (`RPS-01`)**, and **VEXA**, alongside **TÂN THANH DUNG** and **TT25 Investment Consulting** case studies.
- Removed the internal `design-system.html` page to keep the public site strictly focused on production work.

---

## [0.7.0] - 2026-12-10

### Added
- Connected the live TT25 Investment Consulting domain (`https://tt25.vn`) across the homepage, case studies hub, TT25 case study, profile entity metadata, and repository documentation.
- Added official TT25 Investment Consulting and TÂN THANH DUNG brand assets.
- Added three production-ready TT25 case study views covering the public website, SLA Command Center, and five-stage case workflow.
- Added SVG favicon (`assets/favicon.svg`) across all pages and Open Graph metadata on `pages/design-system.html`.

### Fixed
- Corrected the canonical URL and internal navigation paths on the TT25 case study page.
- Corrected the TÂN THANH DUNG name across visible content and metadata.
- Repaired broken navigation, footer, script, and canonical paths across nested case study and brand pages.
- Restored the native cursor as a safe fallback and improved mobile navigation, responsive case-study layouts, focus states, and reduced-motion behavior.
- Turned Journal topic chips into working filters and removed false “Read entry” affordances.
- Updated nested page breadcrumb home links (`../../index.html` -> `/`) and fixed inline `justify-between` flex rules to `justify-content: space-between;`.

## [0.6.0] - 2026-07-29

### Added
- Created **Design System & UI/UX QA Hub** at `design-system.html`.
- Implemented **Clean Directory Route Handlers** (`brands/fixory-lab/`, `case-studies/tan-thanh-dung/`).
- Added 7-file architectural documentation suite in `docs/` (`ARCHITECTURE.md`, `DESIGN_SYSTEM.md`, `UI_QA.md`, `ROADMAP.md`, `CONTRIBUTING.md`, `CODING_STANDARDS.md`, `PROJECT_STRUCTURE.md`).

### Fixed
- Fixed navbar link hover state consistency and synchronized 5-item top menu across all pages.
- Restored 100% exact original master CSS rules (12.3 KB) and standalone JS script for full cross-browser visual fidelity.

---

## [0.5.0] - 2026-07-29

### Added
- Added `journal.html` (System Architect Essays & Notes Hub).

---

## [0.4.0] - 2026-07-29

### Added
- Added `case-studies.html` (Enterprise Case Studies Hub).
- Published multi-project case study for TÂN THANH DUNG (Project 01: Corporate Digital Ecosystem & Project 02: Business OS).
- Published service case study for TT25 Investment Consulting.

---

## [0.3.0] - 2026-07-29

### Added
- Added `brands.html` (Brands Founded Hub).
- Published technical profiles for `FIXORY Lab` (Repair OS), `TUCTAC Studio` (Commerce OS), and `Arsvix` (Edge Vision OS).

---

## [0.2.0] - 2026-07-28

### Added
- Redesigned homepage (`index.html`) with Mission Control art direction, Archivo Black massive typography, and custom crosshair cursor.

---

## [0.1.0] - 2026-06-07

### Initial Commit
- Initial repository setup and public portfolio release on GitHub Pages.
