# Flexdesk feature guide

The first visit displays a keyboard-accessible Quick guide. Use Next, Back, Open this feature, Skip guide or Close; reopen it any time using Quick guide at the top of the workspace. Only a local dismissal flag is saved for onboarding. If browser storage is unavailable the guide may appear again on a later visit.

## 1. Welcome to Flexdesk

Use the overview to see membership activity, the daily schedule, seat capacity and attendance. The workflow cards open the available administrative actions.

## 2. Manage membership records

Open Members, use Add member, then enter a sample label beginning with Demo Member. Choose a plan and status, edit the record or extend it through Renewals. Never add real names.

## 3. Plan classes and sessions

Open Classes. Schedule a class with the available type, coach, date, time and capacity, or use the weekly-series action to add repeated sessions.

## 4. Reserve seats and record attendance

Open Bookings, reserve a seat for an active sample member in an available class, then check in or cancel the reservation. Capacity validation prevents overbooking.

## 5. Track membership dates

Open Renewals to view due and overdue membership dates and recorded extensions. Select a term to renew a sample membership; no billing or payment occurs.

## 6. Review attendance and reports

Open Attendance to filter sample check-in records. In Reports choose a date range to inspect capacity and download CSV. Reset demo restores the original sample records.

## Local data and reset

Use sample records only. Nothing is connected to a real production data service. The Reset demo control restores original sample data in the browser; the Quick guide remains available for reopening.

## Dashboard analytics

Dashboard charts summarize current sample membership statuses, booking outcomes across all records, and today’s reserved versus available class seats. Counts come from local state and update when records change. The Share ideas on GitHub link opens the repository Discussions page.

## Home, scheduling and facility map

On the home page choose **Fill account details** in the Shared sample account card, then **Open sample workspace** to enter. Select **Reserve a class** to navigate to the scheduling workflow after sign-in. Complete a local booking using sample labels only; no request is sent. The map links to related operations views using an illustrative facility plan. Select **Sign out** to return to the home page; records remain local to this browser.

## Communication drafts / WhatsApp

Choose **WhatsApp drafts** near the top of the local workspace. The page suggests a generic message purpose based on the current workflow. Select a template, review, then choose **Open WhatsApp** to open the unedited template in WhatsApp and select a recipient yourself. Edit and copy a draft locally; edited drafts never enter the WhatsApp URL. No recipient is preset. Messages are not sent automatically, no API or webhook is used, and no record is accessed by the draft feature. Never enter personal, medical, employee, student, financial, account, or other sensitive information. The chosen fixed template is handed to WhatsApp only on your explicit click.

## Staff & payroll

Open the sample workspace and choose **Staff & payroll** near the top of the workspace.

1. **Employees:** add or edit sample staff labels, roles, and hourly rates (INR, integer paise; 100 paise = ₹1).
2. **Leave:** request inclusive dates, then approve or decline. Resolve conflicting shifts before approval.
3. **Shifts:** select an employee, date and same-day start/end; overlapping shifts and approved leave are rejected.
4. **Payroll:** choose a date range and calculate illustrative gross pay from scheduled minutes and the current sample hourly rate, rounded per employee. This is not attendance verification, statutory payroll, a payslip, a shared HR database, or an actual payment.

The workforce area is browser-local and separate from other record models, including existing staff or payroll records. Use fictional labels and amounts; do not enter real employee information. Reset only workforce sample records from the staff workspace. For a dedicated payroll workflow, explore [PayLedger](https://vikram-pagadala.github.io/payroll-management-system/). Send feature ideas through this project's GitHub Discussions.

### Reports & exports
Open the Reports navigation item, use the date inputs to narrow dated records, and clear/reset the range to return to the default. Download the report CSV or choose **Print / Save as PDF** to use your browser’s native print dialog. Select Save as PDF if available. Reports use browser-local sample records only; no data is uploaded.
