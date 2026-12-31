# Flexdesk — Gym Management System

![Flexdesk logo](logo.svg)

An open-source, responsive **gym administration workspace with sample records** built with plain HTML, CSS and JavaScript. It runs locally or on GitHub Pages and needs no backend or app dependencies.

> Sample records only. Do not enter real names, contact details, health information, payments or member records. Flexdesk is not a real club booking or payment system, and offers no workout recommendations.

[Feature guide and walkthrough](GUIDE.md) · First visit opens the Quick guide; reopen from the workspace any time.

## Features

| Workspace | Functionality |
|---|---|
| Overview | Active-membership counts, today’s class capacity, reservations and check-ins, plan mix |
| Members | Create, edit, search and delete sample member labels; assign Starter, Flex or Unlimited plans and Active, Paused or Expired status |
| Classes | Create and edit sample group sessions, filter by date, choose a sample coach and set capacity |
| Bookings | Reserve seats for active demo members, prevent double bookings and coach conflicts, cancel or record same-day check-ins |
| Renewal desk | Membership expiry date tracking, 7/30/90-day due filters, 30/90/365-day extensions and renewal history |
| Weekly classes | Generate 2–12 weekly sessions with shared validated attributes; reject the entire series on any conflict |
| Attendance history | Filter sample check-in records by membership and date range |
| Reports | Row-level capacity totals, reservations, check-ins and cancellations, with filtered CSV download |
| Reset | Restore the example dataset and remove local changes |

The demo models 30-minute class slots, administrative labels, and booking history. It does not track actual workouts, payments, memberships dates or health data. A member cannot be deactivated while they have outstanding reservations, and a class cannot be moved to another slot while active booking records refer to it.

## Public workspace access

Open the home page and use the public sample account `admin@flexdesk.com` with password `Admin#9999`. The shared account is an interface preview, not server authentication or authorization. Do not enter personal records. Sign out to return to the home page. The booking shortcut opens the existing locally validated scheduling workflow after sign-in. The map is an illustrative floor plan with links to related workspace views, not a real venue. The dashboard and workflow steps use the existing sample-state metrics.

## Start locally

From the repository root:

```sh
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). Use a modern browser; direct `file://` access is not supported by many browsers for ES modules.

Optional automated tests require Node.js 20+:

```sh
npm test
```

## Host via GitHub Pages

Fork or publish this repository, then go to **Settings → Pages**, choose **Deploy from a branch**, set the source to **main** and **/(root)**, and save. Open the deployment URL displayed by GitHub Pages.

## Architecture

```mermaid
flowchart LR
 A[Static interface and native dialogs] --> B[Validated data operations]
 B --> C[Local demo state]
 C --> A
 D[Synthetic seed and reset] --> C
```

The UI uses native browser dialogs, semantic tables, and relative paths; navigation uses URL fragments. `model.js` contains state transition functions and validation rules; `app.js` renders the views. The Node tests cover synthetic data, scheduling and renewal constraints, history and reports, persistence migration, and a minimal DOM entry smoke check.

There are no external application assets, analytics or API calls. Changes are held in unencrypted browser localStorage; they are unavailable to other users/devices. If storage is disabled, data lasts only until a reload. No backend authentication, medical or fitness records, billing, synchronization, or production audit log is implemented. Renewal dates do not trigger background notifications; recurring classes are generated as individual records. These are the current workspace limitations.

## Feedback and contributions

Suggest feature ideas and give feedback in [GitHub Discussions](https://github.com/Vikram-Pagadala/gym-management-system/discussions). For genuine reproducible bugs use [Issues](https://github.com/Vikram-Pagadala/gym-management-system/issues) with sample test data only.

Fork the project and submit focused contributions. See [CONTRIBUTING.md](CONTRIBUTING.md) and our [code of conduct](CODE_OF_CONDUCT.md).

MIT licensed. [LICENSE](LICENSE).

## Dashboard analytics

Dashboard charts summarize current sample membership statuses, booking outcomes across all records, and today’s reserved versus available class seats. Counts come from local state and update when records change. The Share ideas on GitHub link opens the repository Discussions page.

## Communication drafts / WhatsApp

Choose **WhatsApp drafts** near the top of the local workspace. The page suggests a generic message purpose based on the current workflow. Select a template, review, then choose **Open WhatsApp** to open the unedited template in WhatsApp and select a recipient yourself. Edit and copy a draft locally; edited drafts never enter the WhatsApp URL. No recipient is preset. Messages are not sent automatically, no API or webhook is used, and no record is accessed by the draft feature. Never enter personal, medical, employee, student, financial, account, or other sensitive information. The chosen fixed template is handed to WhatsApp only on your explicit click.

## Staff & payroll

Open the sample workspace and choose **Staff & payroll** near the top of the workspace.

1. **Employees:** add or edit sample staff labels, roles, and hourly rates (INR, integer paise; 100 paise = ₹1).
2. **Leave:** request inclusive dates, then approve or decline. Resolve conflicting shifts before approval.
3. **Shifts:** select an employee, date and same-day start/end; overlapping shifts and approved leave are rejected.
4. **Payroll:** choose a date range and calculate illustrative gross pay from scheduled minutes and the current sample hourly rate, rounded per employee. This is not attendance verification, statutory payroll, a payslip, a shared HR database, or an actual payment.

The workforce area is browser-local and separate from other record models, including existing staff or payroll records. Use fictional labels and amounts; do not enter real employee information. Reset only workforce sample records from the staff workspace. For a dedicated payroll workflow, explore [PayLedger](https://vikram-pagadala.github.io/payroll-management-system/). Send feature ideas through this project's GitHub Discussions.


## Interaction and accessibility

Short press feedback, disclosure transitions and success/error feedback use one motion language in light and dark mode. Successful record changes use a small check reveal; informational and failed actions remain distinct. Reduced-motion preferences disable these effects. Native scrolling and keyboard workflows are preserved. No new library or backend is required.

### Reports & exports
Open the Reports navigation item, use the date inputs to narrow dated records, and clear/reset the range to return to the default. Download the report CSV or choose **Print / Save as PDF** to use your browser’s native print dialog. Select Save as PDF if available. Reports use browser-local sample records only; no data is uploaded.
