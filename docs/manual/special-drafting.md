---
title: Provisional Appointment
summary: Move one officer outside the batch cycle, print the waiting appointments on one form, and upload many provisional appointments.
order: 40
module: provisional-appointment
---

Provisional Appointment moves a single officer to a new ship on a signal's authority, without a batch. Each appointment has a **Posting Type**: **Complement**, **Vice**, **TY** or **DW**. An appointment waits until its form is printed. Printing moves the officers.

## Provisional Appointment {#special-drafting-proposal screen=appointment.provisional}

This page lists the provisional appointments that are waiting to be printed. Each row shows the officer, where it goes, the posting type and the WEF.

![Provisional appointments waiting to be printed](shot:special-drafting-proposal-list)

### Appoint an officer {#special-drafting-draft-rating needs="appointment.provisional add"}

1. Open [Provisional Appointment](#appointment/provisional).
2. Press **Appoint an Officer**.
3. Find the **Officer**. Type two characters of the Service Number or name and press the officer. Any current officer can be appointed, in a batch or not.
4. Choose the **Posting Type**.
5. Choose **Appointed To**, the new ship. It must be an active ship and not the one the officer is on.
6. Type the **Authority**.
7. Choose the **WEF**, the day the officer moves. It must be after the day the officer joined its ship, and not more than a year ahead.
8. Type the **Deployment/Vice** if the posting type is **Vice**. It is required for Vice.
9. Add a **Remark** if you need one.
10. Press **Appoint Officer**.

![The Appoint an Officer dialog](shot:special-drafting-draft-dialog)

A WEF after today reads **Scheduled when printed**. The system moves the officer on that day.

### Read or remove an appointment {#special-drafting-read-draft needs="appointment.provisional view"}

1. Press a row. The appointment opens with the officer's current posting and the appointment's details.
2. Press **Appointment Letter** to open the letter in the preview.
3. {needs="appointment.provisional delete"} Press **Remove** and confirm to cancel the appointment.

> **Tip:** Use the **Search** box and **Posting Type** filter to narrow a long list.

## Provisional Appointment Report {#special-drafting-report screen=appointment.provisional-report}

The report prints the waiting appointments of one posting type on one form, and keeps the forms already printed.

![The Provisional Appointment Report](shot:special-drafting-report-page)

### Print a form {#special-drafting-print-form needs="appointment.provisional-report view"}

1. Open [Provisional Appointment Report](#appointment/provisional-report).
2. Choose a **Posting Type**.
3. Read the line under it, for example **2 officers on this form: 1 moves when it is printed, 1 is scheduled for a later WEF.**
4. Press **Preview Appointment Form** to read the form first.
5. {needs="appointment.provisional-report edit"} Press **Print and Mark Printed**.
6. Confirm. The form gets a number such as `SDF-2026-0002`.

> **Important:** Printing is all or nothing. Each officer with a WEF today or earlier moves now. If one appointment cannot move, the print stops and the message names it. Fix that appointment and print again.

### Reprint a form {#special-drafting-reprint-form needs="appointment.provisional-report view"}

1. Scroll to **Printed Forms**.
2. Press the form.
3. Press **Reprint Form**.

## Excel Upload {#special-drafting-upload screen=appointment.upload}

Excel Upload adds many provisional appointments from one Excel workbook.

### Upload provisional appointments {#special-drafting-upload-drafts needs="appointment.upload add"}

1. Open [Excel Upload](#appointment/upload).
2. Press **Download Template**. The columns are Service No, Appointed To, Authority, WEF, Posting Type, Deployment/Vice and Remark.
3. Fill in one row for each appointment.
4. Press **Choose an .xlsx workbook** and pick the file.
5. Read the review. It checks every row first and names each problem.
6. Press **Import**. The ready rows are added together as appointments not yet printed.

If the page says **The file could not be read as an Excel workbook**, save the file as `.xlsx` and choose it again.

```shot special-drafting-proposal-list
open: #appointment/provisional
as: admin
crop: #app-main
height: 520
marks:
  1: button "Appoint an Officer" | Appoint an officer
```

```shot special-drafting-draft-dialog
open: #appointment/provisional
as: admin
do:
  - click: button "Appoint an Officer"
  - wait: button "Appoint Officer"
crop: modal
marks:
  1: button "Appoint Officer" | Save the appointment
```

```shot special-drafting-report-page
open: #appointment/provisional-report
as: admin
crop: #app-main
height: 560
marks:
  1: button "Preview Appointment Form" | Read the form first
  2: button "Print and Mark Printed" | Print and move the officers
```
