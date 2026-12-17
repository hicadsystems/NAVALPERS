---
title: Provisional Appointment
summary: Move one officer outside the batch cycle on a signal, print the Appointment Letter for a signal, and upload NAVPERS's workbook of provisional appointments.
order: 40
module: appointment
---

Provisional Appointment moves a single officer to a new ship on a signal, without a batch. Several officers can share one **Signal Code**, and the **Appointment Letter** lists them all. The officer moves on the **WEF**: at once when the WEF is today or earlier, otherwise on that day.

## Provisional Appointment {#provisional-appointment-page screen=appointment.provisional}

This page lists every provisional appointment: the officer, where the officer is appointed to and as what, the WEF and the Signal Code. Three figures above the list count the appointments, those still scheduled and the Signal Codes.

![Provisional appointments](shot:provisional-appointment-list)

### Appoint an officer {#provisional-appointment-appoint-officer needs="appointment.provisional add"}

1. Open [Provisional Appointment](#appointment/provisional).
2. Press **New Provisional Appointment**.
3. Find the **Officer**. Type two characters of the Service Number or name and press the officer. The dialog shows where the officer is now. An officer in an open batch, or with a move still to come, cannot be appointed, and the dialog says so.
4. Type the **Signal Code**, for example `NHQ/NP/APPT/154/2026`. A Signal Code that closed a batch cannot be used here.
5. Type the **WEF**. It must be after the day the officer joined the present ship, not before the officer's Date of Commission, and not more than a year ahead.
6. Choose **Appointed To**, the new ship, and **Appointed As**.
7. Type the **Deployment/Vice** and a **Remark** if you need them.
8. Press **Appoint**.

![The New Provisional Appointment dialog](shot:provisional-appointment-dialog)

A WEF after today reads **Scheduled**. The system moves the officer on that day.

### Read, complete or remove an appointment {#provisional-appointment-read needs="appointment.provisional view"}

1. Press a row. The appointment opens with the officer's present ship and the appointment's details.
2. {needs="appointment.provisional edit"} Press **Set Appointed As** when the appointment came from an upload and has none yet. Choose it and press **Save**.
3. {needs="appointment.provisional delete"} Press **Remove** and confirm to cancel an appointment that is still **Scheduled**. Once the officer has moved, a correction is made on the officer's record.

> **Tip:** Use **Signal Code**, **Status** and **Service No or Name** to narrow a long list.

### Print the Appointment Letter {#provisional-appointment-print-letter needs="appointment.provisional view"}

1. Press **Appointment Letter** at the top.
2. Choose the **Signal Code**.
3. Press **Preview Letter**. The letter lists every officer appointed on that signal. Press **Download** or **Print**.

## Excel Upload {#provisional-appointment-upload screen=appointment.upload}

Excel Upload adds many provisional appointments from NAVPERS's workbook, one row for each officer, found by **Svc_No**.

![Excel Upload for provisional appointments](shot:provisional-appointment-upload-page)

### Upload provisional appointments {#provisional-appointment-upload-rows needs="appointment.upload add"}

1. Open [Excel Upload](#appointment/upload).
2. Press **Download Template**. The columns are SN, Name, Rank, Sex, Svc_No, Present_Appt, DOJ, Authority, New_Appt, WEF and REMARKS. Authority is the Signal Code and New_Appt the new ship.
3. Fill in one row for each appointment.
4. Press **Choose an .xlsx workbook** and pick the file.
5. Read the figures: rows ready, with warnings, skipped and with errors. **Rows to Check** names each problem with its column. Name, Rank, Sex, Present_Appt and DOJ are checked against the record and only warn; the record's details are kept.
6. Press **Import**. Each officer moves on the row's WEF; a later WEF is scheduled.
7. Open [Provisional Appointment](#appointment/provisional) and set each new appointment's **Appointed As**. It is not on the sheet.

If the page says **Only modern Excel (.xlsx) workbooks are accepted**, save the file as an Excel workbook and choose it again. Press **Download These Rows** to take the rows to check as a workbook.

```shot provisional-appointment-list
open: #appointment/provisional
as: admin
crop: #app-main
height: 520
marks:
  1: button "Appointment Letter" | The letter for one Signal Code
  2: button "New Provisional Appointment" | Appoint an officer
```

```shot provisional-appointment-dialog
open: #appointment/provisional
as: admin
do:
  - click: button "New Provisional Appointment"
  - wait: button "Appoint"
crop: modal
marks:
  1: button "Appoint" | Save the appointment
```

```shot provisional-appointment-upload-page
open: #appointment/upload
as: admin
crop: #app-main
marks:
  1: button "Download Template" | NAVPERS's sheet
  2: button "Choose an .xlsx workbook" | Then choose the filled workbook
```
