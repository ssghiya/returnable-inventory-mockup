# Department-wise Returnable Inventory module

Status: interactive frontend mockups are implemented in an isolated preview.
Production integration, backend APIs, and database changes are not implemented.

## Interactive design preview

The module is named **Returnable Inventory**, with **Issue Items** and
**Receive Return** as its main actions.

This is a standalone project in `D:\working\returnable-inventory-mockup`,
outside the inventory app. From this directory, run:

```sh
npm install
npm run dev
```

Open `http://127.0.0.1:5198`. The six screens are Overview, Items & Stock, Issue
Items, Receive Return, Issue Register (Outstanding & Overdue), and People.
Use the department selector to review Central Store, Mechanical, and Museum.

The preview uses the existing app's blue/white visual language and has phone
and desktop layouts. Item names are transcribed from the attached register
photo; quantities, dates, and department allocations are illustrative. A separate
Word document has not been supplied in the conversation.

Issues, partial returns, damaged returns, item/person additions, register filters,
and CSV export work with sample data. Saved records and person photos persist in
this browser using IndexedDB. The footer shows when local saving has completed.
**Reset demo** restores the JSON sample records and removes saved demo photos,
after confirmation.
People have a home department, selected when adding a person and displayed
alongside their name. A person's department is separate from the issuing store.
The People page offers Cards and Table views with the same search, balances,
history, and return actions. The selected view stays active while navigating
between screens or departments in the preview.
An optional person photo can be uploaded or captured with the device camera.
Mobile capture opens the native camera picker; desktop capture requests webcam
permission. Clicking a person's avatar opens their photo for replacement or
removal. Photos are resized locally and saved with the person's record on this
device. This feature does not perform biometric identification.
The Issue Register groups all matching issue lines under one heading per person,
with one Receive Return action for the group. Original slip IDs, due dates, and
partial-return balances remain visible for each item. CSV export includes both
the issuing department and the person's department.
The preview has its own dependencies, HTML entry, styles, and Vite configuration.
It does not import the production app, authentication, or API clients.

Run `npm run build` for the TypeScript check and standalone build, and
`npm run lint` for lint checks.

## Editable JSON data

The React pages load their initial records from these files:

- `src/data/people.json` — names, person/card IDs (`code`), home departments,
  supervisors, and optional `photo` image URLs.
- `src/data/items.json` — each department's item catalogue and opening stock.
- `src/data/loans.json` — issued items, original slip IDs, dates, and balances.
- `src/data/returns.json` — example return entries.

Person IDs and item IDs connect the records. Keep each person's `code` unique;
the scanner uses this as the card-number lookup key. Edit the JSON files, reload,
and choose **Reset demo** to load the updated sample data. Changes made through
the UI are saved in this browser and do not write back to these files.

## Local demo storage

GitHub Pages serves the frontend and its initial JSON files. It does not host a
writable application database. IndexedDB stores saved people, photos, items,
issues, and returns in the current browser, scoped to this demo's site path.
Reopening the same URL in the same browser restores those records.

Saved changes are not shared between devices or browser profiles. Clearing site
data, using a private browsing session, or choosing **Reset demo** can remove the
local records. A shared database would be needed for multiple devices to see the
same saved photos and transactions. Uploaded images and saved local records are
not committed or uploaded to GitHub. Screenshots from local testing are excluded
from the repository.

## GitHub client review

The `client-review` branch has a GitHub Actions workflow that builds this
standalone app and deploys `dist` to GitHub Pages. In the repository's
**Settings → Pages**, select **GitHub Actions** as the source, then run
**Client review preview** from the Actions tab. Further pushes to `client-review`
build and deploy automatically.

The workflow sets the Vite base path to the repository name so navigation,
images, and local OCR assets work under a GitHub Pages project URL. For an
equivalent local build, set `GITHUB_PAGES_BASE=/returnable-inventory-mockup/`
before running `npm run build`.

The repository's visibility and GitHub plan determine whether GitHub Pages can
be enabled. Hosting the app does not upload photos or records saved in a
reviewer's browser.

## Test a card scan

1. Open **People → Scan card**.
2. Choose **Upload photo**, or **Take photo** to use the device camera.
3. The browser reads the printed card number and looks for an exact match in the
   people records. Check or correct the number if the image is unclear; multiple
   possible matches require selecting a number.
4. The matching person's saved details and items from the current store appear.
   **Open items** opens their grouped register; **Return** opens their return list.

Card number **2495** has a clearly labelled demo record in `people.json`, with
two Kanni and one Tasla issued from Central Store. Its name, department, and
transactions are illustrative, not extracted from the supplied card. The supplied
image was successfully tested with the actual browser OCR engine. It is not
bundled as a public app asset.

You can also enter a card number manually. Unknown numbers show **Person not
found**. OCR can misread blurred or damaged printing; the number remains editable.
The English OCR model reads printed Latin letters and digits. The scanner does
not recognize faces or validate every field on an ID card.

OCR runs inside a browser worker using Tesseract.js. The worker, WebAssembly
engine, and language model are copied from installed packages into `public/ocr`
by `scripts/prepare-ocr.mjs`, automatically on install, dev startup, and build.
They are served with the frontend; card images are not uploaded to an OCR service
or backend. `npm run prepare:ocr` recreates these generated assets if needed.
Camera capture needs browser permission; desktop webcam access requires localhost
or HTTPS. Mobile capture uses the native camera picker.

## Purpose

Add one reusable module for departments that lend tools or other reusable items
to labourers and receive them back later. Central Store and Mechanical use it
initially. Museum and other departments can be enabled later through a setting.

Each department owns its module item list, stock, issues, and returns. This
catalogue is separate from the existing main inventory item list.

## Department access

- Reuse existing application sign-in and department records.
- Enable the module per department rather than hardcoding department names.
- Department operators manage only their department's items and transactions.
- Administrators can view a combined report and filter by department.
- Derive the operating department from the authenticated user. Validate access
  on the server for every item, person, issue, return, and report request.
- Some existing roles use Central Store as their `InventoryDepartmentId`.
  Do not automatically apply that mapping to this module; ownership follows
  the user's actual department and explicit module permissions.

For example, Mechanical's hammer and Central Store's hammer are separate item
records with independent balances, even when their names are identical.

## Pages

Use one navigation entry, **Returnable Inventory**, containing:

| Page | Purpose |
| --- | --- |
| Overview | Available stock, items with people, due today, and overdue issues |
| Items & Stock | Department item catalogue, opening stock, receipts, and adjustments |
| People | Person code, name, supervisor or contractor, and active status |
| New Issue | Select person, add items and quantities, set issue and due dates |
| Receive Return | Find a person's outstanding issues and record full or partial returns |
| Register | Daily transactions, outstanding items, overdue items, and person history |

The user confirmed that phone and desktop users access the same website.
The module therefore needs responsive screens in the existing React frontend,
using the existing ASP.NET backend for its eventual production APIs.

## Daily workflow

1. The operator selects a labourer by person code or name. Show their current
   outstanding items before adding a new issue.
2. The operator adds one or more items, quantities, issue date, due date, and
   optional remarks or supervisor.
3. Saving creates an issue slip and reduces available stock. Items held by the
   labourer remain owned by the department.
4. When items come back, the operator selects the original issue lines and
   records the returned quantity, return date, and condition.
5. Each return is saved as its own transaction. Multiple partial returns are
   allowed, and the original issue remains available in history.
6. The register calculates the remaining balance and overdue state.

Example: Mechanical has 10 spanners and issues 3 to a labourer. Available stock
becomes 7 and the labourer holds 3. Returning 2 in good condition makes available
stock 9, records returned quantity 2, and leaves 1 outstanding.

Due dates can default to the same day or a department-configured borrowing
period. Operators can choose a different due date when necessary.

## Register matching the supplied photo

| Field | Meaning |
| --- | --- |
| Department | Owning department; useful in the administrator's combined view |
| Slip number | Identifies the original issue |
| Person ID / name | Identifies the labourer |
| Item | Item from this department's module catalogue |
| Qty issued | Quantity on the original issue line |
| Qty returned | Total physical returns linked to that line |
| Issue date / due date | Original issue date and expected return date |
| Balance | Quantity still awaiting return or an approved resolution |
| Status | Open, partially returned, returned, or otherwise resolved |
| Days overdue | Days after the due date while a balance remains |

Overdue is a separate indicator: an issue can be both partially returned and
overdue. Calculate dates using the configured business timezone; an item due
today is not overdue until the following day.

Support filtering by person, item, date range, status, and department where
authorized. Provide print and spreadsheet export of the filtered register.

## Stock and history rules

- Record opening stock and later receipts as transactions.
- Prevent issuing more than the current available quantity.
- Prevent returning more than the outstanding quantity on an issue line.
- Enforce these checks inside database transactions with concurrency protection.
- Support safe request retries so mobile connection interruptions do not create
  duplicate issues or returns.
- Separate available stock, items with people, and damaged/quarantined stock.
- A damaged physical return reduces the labourer's outstanding quantity but
  goes to quarantine rather than immediately becoming available for reissue.
- Record lost-item resolutions or write-offs explicitly, with an authorized
  operator and reason. They are not physical returns and add no available stock.
- For ordinary returns, balance is issued minus returned. If a write-off is
  approved, show its quantity separately and subtract it from the unresolved
  balance without including it in returned quantity.
- Use audited corrections or reversals for posted transactions. Do not silently
  overwrite history or delete people/items referenced by transactions.
- Validate positive quantities, item units, and issue/return chronology.
- Every saved transaction records its operator and creation time.

## Proposed storage and integration

Add dedicated tables in the existing database, using an `issue_return_` prefix.
Keep the existing inventory APIs and main item identifiers independent.

| Proposed table | Responsibility |
| --- | --- |
| `issue_return_settings` | Department enablement, borrowing defaults, and settings |
| `issue_return_items` | Department-owned item code, name, unit, and active status |
| `issue_return_people` | Person identity; department-local or shared as decided below |
| `issue_return_issues` | Slip header, owning department, person, date, and operator |
| `issue_return_issue_lines` | Item, quantity, and due date |
| `issue_return_returns` | Return header, department, date, and receiving operator |
| `issue_return_return_lines` | Original issue line, quantity, and condition |
| `issue_return_stock_movements` | Receipts, issues, returns, corrections, and disposals |

All department-owned records carry `department_id`; database constraints and
server validation must prevent linking a department's records to another
department's items or transactions. Return lines must refer to original issue
lines, rather than matching only person and item names.

Stock movements should be the auditable source of stock balances. Any stored
balance used for fast availability checks must update in the same transaction.
Quantities held by a person are derived from issue lines and their linked
returns/resolutions.

Suggested application locations:

- React pages and hooks: `frontend/src/features/issueReturn/`
- ASP.NET application feature: `backend/JKPInventory.Application/Features/IssueReturn/`
- Dedicated API routes under `/api/issue-return/`
- Infrastructure repositories and transaction services following existing conventions

The current shared-database startup validates the schema without applying
migrations. New tables therefore need an explicit additive migration and a
deployment step, tested first against an isolated database.

## Initial delivery and verification

Deliver department enablement, item and person lists, opening stock, receipts,
multi-item issues, partial returns, and the outstanding/overdue register first.
Record damaged returns in quarantine; add detailed repair processing, barcodes,
reminders, and serial-number tracking only when required.

Verify department isolation, stock conservation, simultaneous issues and returns,
partial returns, retry handling, and due-date boundaries. Check the core screens
at phone and desktop sizes using isolated test data.

If existing paper records are imported, import outstanding loans with their
original issue/due dates and reconcile available stock to a physical count.
Do not reset historical issue dates to the import date.

## Decisions to confirm before implementation

1. **People:** Are person IDs shared across departments, so the same labourer
   should be selected from a common directory, or does each department maintain
   its own person list? A shared directory still requires department-scoped
   transaction access and limited visibility of personal details.
The prototype uses a common sample person directory for demonstration only.
The production person-directory policy is still open; it does not block visual
review of the mock screens.

Confirmed: the first release is for returnable items only. Consumables may be
considered later. Mobile and desktop use the same website.
