# CampusSync — Universal College Ecosystem

Built for the **Campus & Industries | Build Smarter Ecosystems** hackathon, **CampusSync** unifies faculty administration, class mentoring, peer-to-peer study collaboration, assignment evaluation, and attendance risk analytics inside a single role-based web application.

---

## Problem Statement

College campuses rely on fragmented tools: spreadsheets for attendance, messaging groups for study notes, email threads for faculty circulars, and static portals for assignments. As a result:
- Class teachers lack a unified 360° view to spot students slipping below the 75% attendance threshold early.
- Faculty have no dedicated, student-isolated vault for question paper drafts and internal audit sheets.
- Students struggle to find peer notes or control access to curated exam material, and have no structured way to request specific notes from classmates.
- Students lack an immediate feedback loop showing how many classes they can safely miss or must attend to stay compliant.

## Chosen Vertical

**Campus** (Higher Education Academic Operations, Faculty Administration, and Peer Study Collaboration).

## Solution

CampusSync provides a strict role-based workspace (`Student`, `Teacher`, and `Class Teacher`) with seven integrated modules:

1. **Authentication & Brute-Force Security:** Role-aware Sign In / Sign Up (`Student` vs `Teacher` with Class Teacher assignment), 3-attempt consecutive failure lockout for 15 minutes with live countdown timer, and one-click Judge Demo Credentials.
2. **Class Teacher Student 360° Directory:** Searchable class roster with At-Risk filtering (`< 75%`), one-click CSV export, and a slide-over 360° profile drawer containing guardian contacts, subject-wise attendance, internal marks, assignment history, and private mentor notes.
3. **Private Faculty Vault:** Teacher-only confidential document hub validating `.pdf`, `.docx`, and `.pptx` uploads up to 5 MB with category filtering, metadata preview, and downloads.
4. **Public Student Hub with Granular PDF Access Control:** Shared study repository supporting `Open to All` and `Request Access` PDFs, helpful upvotes, message-backed access requests, and an uploader approval/denial workflow that immediately unlocks downloads.
5. **Student-to-Student Request Board:** Dual-mode peer request system supporting an open Public Campus Board and targeted Direct Requests (via searchable classmate selector) with a "Requests for Me" fulfillment inbox.
6. **Direct Assignment Manager:** Class-wide or individual multi-select student assignments with due-date countdowns, automatic `On Time` / `Late` tagging on upload, and inline marks + faculty feedback grading.
7. **Attendance & Academic Growth Analytics (Recharts):** Teacher cohort bar/pie charts highlighting At-Risk students plus live attendance & internal marks editors; Student 75% safe/needed class calculator with What-If simulator and a Personal Academic Growth Line Chart.

## Approach

- **Zero-Backend Instant Execution:** Designed around a normalized TypeScript client store (`CampusContext`) backed by `localStorage` (`campussync_store_v1`) and pre-populated with realistic seed data (2 teachers, 6 students including 2 At-Risk cases, 5 subjects, vault files, hub PDFs, note requests, and active assignments).
- **Strict Role Isolation:** Navigation items and route views guard against unauthorized role access (e.g., Students cannot view `My Class Students` or `Faculty Vault`).
- **Real Client-Side File Handling:** Uploaded documents are read via `FileReader` into Data URLs, and seeded demo documents synthesize valid downloadable blobs on demand.
- **Resettable Demo State:** A built-in "Reset Demo Data" control in Settings and on the Login screen restores all seeded records and clears lockouts for repeatable judging.

## Tech Stack

- **Framework:** React 19 + TypeScript + Vite
- **Styling:** Tailwind CSS v4 (dark-slate design system, tabular numerals)
- **Charts & Visualizations:** Recharts (`BarChart`, `PieChart`, `LineChart`)
- **Icons:** Lucide React
- **State Persistence:** React Context + `localStorage`

## Assumptions

- Demonstration accounts use `Password123!` and client-side validation to allow zero-setup evaluation without provisioning external auth servers.
- Uploaded file binaries stored in `localStorage` should remain concise (`<= 5 MB` for Faculty Vault, `<= 10 MB` for Student Hub/Assignments) to stay within browser storage limits.
- Attendance risk tiers follow standard university thresholds: `At-Risk` (`< 75%`), `Warning` (`75%–79.9%`), and `Safe` (`>= 80%`).

## Deployment & Local Setup

### Prerequisites
- Node.js 18+ and npm

### Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.

### Production Build
```bash
npm run build
npm run preview
```
The production bundle is emitted to `dist/` and is pre-configured for Netlify via `netlify.toml` and `public/_redirects`.

### Deploy to Netlify
1. **Git Deploy (Recommended):** Push this repository to GitHub/GitLab/Bitbucket, click **Add new site → Import an existing project** in Netlify, and connect the repo. Netlify automatically reads `netlify.toml` (`npm run build` → `dist/`).
2. **Netlify CLI / Manual Drop:**
   ```bash
   npm run build
   npx netlify-cli deploy --prod --dir=dist
   ```
   Or drag and drop the generated `dist/` folder directly into [app.netlify.com/drop](https://app.netlify.com/drop).

