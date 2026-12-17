# Sandhya Feeds Connect — Starter PWA

**Tagline:** One Team. One Platform.  
**Company:** Sandhya Marines Ltd.

## Included
- Mobile-first responsive PWA shell
- Role selection for Management, Manager, Incharges, Electrical, Godown and Sales
- Incharges → General Incharge / Shift Incharge → Unit 1–3 → Shift 1–3
- Last selected role path stored locally, with Change Role option
- Dashboard workspace tiles by role
- Installable PWA manifest and basic service worker
- Development-only placeholder screens

## Add to your GitHub repository
1. Download and extract this ZIP.
2. Upload all extracted files and folders to the root of `gicreativespace/smlfeedscoonect`.
3. Commit the changes to the `main` branch.
4. In GitHub, open **Settings → Pages** and deploy from `main` / root if Pages is being used.

## Important
This is a **starter scaffold**, not the completed reporting system. No real employee data, authentication, database writes, approvals or report calculations are connected yet. Role selection is only a local development preview. Do not use it for live company operations until Firebase Authentication, Firestore and security rules are added.

## Pending before full workflow implementation
- Confirm Monodon production columns: one combined Production column or Unit 1 / Unit 2 / Unit 3 columns.
- Confirm whether Management should see the Power Report.
- Final Godown report fields and Sales entry fields.
- Add the original Sandhya Marines Ltd logo asset (the current SF icon is only a temporary app icon, not the company logo).
- Finalize the exact daily report table and calculations from the supplied report format.
