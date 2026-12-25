# Flexdesk — Gym Management System

An open-source, responsive **fictional gym administration demo** built with plain HTML, CSS and JavaScript. It runs locally or on GitHub Pages and needs no backend or app dependencies.

> Educational demo only. Do not enter real names, contact details, health information, payments or member records. Flexdesk is not a real club booking or payment system, and offers no workout recommendations.

## Features

| Workspace | Functionality |
|---|---|
| Overview | Active-membership counts, today’s class capacity, reservations and check-ins, plan mix |
| Members | Create, edit, search and delete fictional member labels; assign Starter, Flex or Unlimited plans and Active, Paused or Expired status |
| Classes | Create and edit fictional group sessions, filter by date, choose a fictional coach and set capacity |
| Bookings | Reserve seats for active demo members, prevent double bookings and coach conflicts, cancel or record same-day check-ins |
| Reset | Restore the example dataset and remove local changes |

The demo models 30-minute class slots, administrative labels, and booking history. It does not track actual workouts, payments, memberships dates or health data. A member cannot be deactivated while they have outstanding reservations, and a class cannot be moved to another slot while active booking records refer to it.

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

The UI uses native browser dialogs, semantic tables, and relative paths; navigation uses URL fragments. `model.js` contains state transition functions and validation rules; `app.js` renders the views. The seven Node tests cover synthetic data, model constraints, persistence and a minimal DOM entry smoke check.

There are no external application assets, analytics or API calls. Changes are held in unencrypted browser localStorage; they are unavailable to other users/devices. If storage is disabled, data lasts only until a reload. No backend, login system, medical or fitness records, billing, synchronization, or production audit log is implemented.

## Feedback and contributions

Suggest feature ideas and give feedback in [GitHub Discussions](https://github.com/Vikram-Pagadala/gym-management-system/discussions). For genuine reproducible bugs use [Issues](https://github.com/Vikram-Pagadala/gym-management-system/issues) with fictional test data only.

Fork the project and submit focused contributions. See [CONTRIBUTING.md](CONTRIBUTING.md) and our [code of conduct](CODE_OF_CONDUCT.md).

MIT licensed. [LICENSE](LICENSE).
