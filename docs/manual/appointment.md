---
title: Appointment
summary: Move officers between ships. Make an appointment batch, give each officer a New Ship and Appointed As, approve it, close it and date each posting.
order: 30
module: appointment
---

Appointment moves officers from one ship or unit to another. The work goes through a cycle, one page for each stage:

1. **List Of Officers Due** shows who is due and makes a batch.
2. **Movement Of Officers** is where you give each officer a **New Ship** and what the officer is **Appointed As**.
3. **Approval** is where each department approves its part.
4. **Close Batch**, on Movement Of Officers, closes the batch with its **Signal Code**.
5. **Update New Appointment** gives each posting its date, and the officer moves on that date.

**Update Manning Requirement**, **Batch/Signal Content**, **Report** and **Appointment History** help you plan and read the results. To move one officer outside a batch, see [Provisional Appointment](#provisional-appointment-page).

> **Important:** If your account is tied to a department, you see only that department's officers, batches and approvals.

## The Appointment Cycle {#appointment-cycle needs="appointment.proposal view"}

The stages in order, from the first list to the last date.

### Run an appointment from start to end {#appointment-whole-cycle needs="appointment.proposal view"}

1. Open [List Of Officers Due](#appointment/proposal) to see who is due.
2. {needs="appointment.proposal add"} Press **Create Appointment Batch** and confirm. See [Make an appointment batch](#appointment-make-batch).
3. Open [Movement Of Officers](#appointment/review).
4. {needs="appointment.review edit"} Give each officer a New Ship and Appointed As. See [Review a batch](#appointment-review-batch).
5. {needs="appointment.approval approve"} Open [Approval](#appointment/approval) and approve each department. See [Approve a department](#appointment-approve-department).
6. {needs="appointment.review edit"} Back on [Movement Of Officers](#appointment/review), press **Close Batch** and give the Signal Code. See [Close a batch](#appointment-close-batch).
7. {needs="appointment.wef edit"} Open [Update New Appointment](#appointment/wef) and date each posting. See [Set the WEF](#appointment-set-wef).
8. Open [Batch/Signal Content](#appointment/batches) to see how many officers have reported.

## Update Manning Requirement {#appointment-manning screen=appointment.manning}

The manning requirement says how many officers of each rank and specialisation a ship or unit needs. The page shows **Required**, **Aboard** (the officers posted there now) and the **Difference**. It only advises. It never stops an appointment.

![The manning requirement](shot:appointment-manning-list)

### Add a requirement {#appointment-add-requirement needs="appointment.manning add"}

1. Open [Update Manning Requirement](#appointment/manning).
2. Press **Add Requirement**.
3. Choose the **Ship or Unit**, the **Rank** and the **Specialisation**.
4. Type the **Quantity**, from 1 to 99.
5. Press **Add Requirement** in the dialog.

If the page says the requirement already exists, the ship has a line for that rank and specialisation. Edit that line instead.

### Change or remove a requirement {#appointment-edit-requirement needs="appointment.manning edit"}

1. Press the line in the list.
2. Press **Edit**, change the **Quantity** and save.
3. {needs="appointment.manning delete"} Press **Delete** and confirm to remove the line.

### Print the requirement {#appointment-print-requirement needs="appointment.manning view"}

1. Press **Print** at the top.
2. Choose one ship or all ships.
3. The Manning Requirement Report opens in the preview. Press **Download** or **Print**.

## List Of Officers Due {#appointment-proposal screen=appointment.proposal}

This page lists the officers who are due for an appointment. An officer is due after a set number of months on a ship, and each rank has its own number. The numbers are kept in [Settings](#admin/settings), and the line above the list says what they are. The **On Ship** column shows the months, as a coloured pill: green is newly due, amber has waited longer and red is long overdue. The colours only guide your order of work.

![Officers due for an appointment](shot:appointment-proposal-list)

### Make an appointment batch {#appointment-make-batch needs="appointment.proposal add"}

1. Open [List Of Officers Due](#appointment/proposal).
2. Choose a **Branch**, **Specialisation** and **Rank** to narrow the list. Each has **All**. The list only reads.
3. Read the line above the list, for example **57 officers are due, 12 already in a batch**.
4. Press **Create Appointment Batch**.
5. Read the dialog: the batch number, your filters and **Officers to Add**.
6. Press **Create Batch**.

A batch number looks like `APPT-LG-ALL-ALL-000001`. If an open batch with the same filters exists, the officers are added to it. An officer already in a batch is left out, and the dialog says how many.

If the page says **Nobody on this list can be added**, everyone due is already in a batch, or nobody is due. Review that batch, or change the filters.

![The Create Appointment Batch dialog](shot:appointment-create-batch)

## Movement Of Officers {#appointment-review screen=appointment.review}

Here you give each officer a New Ship and what the officer is Appointed As, then close the batch. Pick a batch at the top. The page shows the batch, its progress, what is still missing before it can close, and its officers.

![Reviewing a batch](shot:appointment-review-page)

### Review a batch {#appointment-review-batch needs="appointment.review view"}

1. Open [Movement Of Officers](#appointment/review).
2. Choose the batch in **Batch Number**.
3. Read **Progress**. It says how many officers have a New Ship and Appointed As.
4. Press an officer. Its dialog opens.
5. {needs="appointment.review edit"} Press **Edit Posting**. Choose the **New Ship** and **Appointed As**, and add a remark if you need one. Press **Save Posting**.
6. Read **Manning at the New Ship** in the dialog. It says, for example, **Needs 1, will have 1**. Beside the ship in the list, a pill says **Over by 1** or **Under by 1**. This advises only.
7. {needs="appointment.review edit"} Press **Not Recommended** to hold an officer back. Type the **Reason**, then press **Not Recommended** again. The row is struck out and the Movement List shows it struck out.
8. {needs="appointment.review delete"} Press **Remove** to take the officer out of the batch.

If the page says **This officer is not recommended. Remove the row, or add the officer again.**, an officer you held back cannot be given a ship. Remove it, or add it again.

![An officer in the batch](shot:appointment-review-row)

### Add an officer to a batch {#appointment-add-personnel needs="appointment.review add"}

1. Press **Add Personnel**.
2. Find the officer in **Officer**. Type two characters of the Service Number or name, then press the officer.
3. Type a **Request** if there is one.
4. Press **Add to Batch**.

An officer already in a batch cannot be added.

### Print or export the Movement List {#appointment-print-movement-list needs="appointment.review view"}

1. Press **Print Movement List** to open the batch's Movement List in the preview.
2. Press **Export Excel** to save the batch as a workbook.

### Clear a batch {#appointment-clear-batch needs="appointment.review delete"}

1. Press **Clear Batch**.
2. Read the question and confirm.

> **Important:** Clear Batch removes every officer from the open batch. Use it only when the whole batch was made by mistake.

### Close a batch {#appointment-close-batch needs="appointment.review edit"}

Closing ends the review. The **Close Batch** box above the officers says what is still missing, or **Ready to close**. A batch is ready when every officer has a New Ship and Appointed As, and every department has approved. Closing needs the **Close Batch** privilege; without it the box says so and shows no button.

1. Open [Movement Of Officers](#appointment/review) and choose the batch.
2. Press **Close Batch**.
3. Type the **Signal Code**, the signal that authorises the appointment, for example `NHQ/NP/APPT/135/2026`. A Signal Code is used once, by one batch or by provisional appointments.
4. Check the **Close Date**. It starts as today. It cannot be in the future or before the batch began.
5. Press **Close Batch** in the dialog.

If the box says **Not yet approved**, or that an officer has no New Ship or Appointed As, finish that and try again.

> **Important:** A closed batch is final and is never reopened. A correction is made on the officer's record, and the Audit Trail keeps it.

![The Close Batch dialog](shot:appointment-close-dialog)

## Approval {#appointment-approval screen=appointment.approval}

Each department approves its own officers. The page shows one row for each department with its total and its status, **Waiting** or **Approved**.

![Approval by department](shot:appointment-approval-list)

### Approve a department {#appointment-approve-department needs="appointment.approval approve"}

1. Open [Approval](#appointment/approval).
2. Press the department. Its dialog shows the totals by rank and each officer with the ship.
3. Press **Approve Department**.
4. Type the **Approving Rank**, **Name** and **Appointment** of the officer who approves.
5. Press **Approve**.

If the page says **This department has no officers in an open batch to approve**, there is nothing waiting for that department.

### Export the approval lists {#appointment-export-approval needs="appointment.approval view"}

1. Press **Export Excel All Departments** at the top, or **Export Excel** in a department's dialog.

## Update New Appointment {#appointment-wef screen=appointment.wef}

WEF is the date a posting takes effect. An officer moves to the new ship on that date. A date today or earlier moves the officer at once. A later date is scheduled, and the system moves the officer on that day.

![Dating a batch's postings](shot:appointment-wef-list)

### Set the WEF {#appointment-set-wef needs="appointment.wef edit"}

1. Open [Update New Appointment](#appointment/wef).
2. Choose a closed batch in **Batch Number**.
3. Press an officer.
4. Press **Set WEF**, choose the date and save.

To date a whole department: press **Set WEF for Department**, choose the **Department**, choose the **WEF Date** and press **Save WEF**. The date cannot be before the Signal Code's date. Officers with no New Ship are left out. A WEF is never before the officer's Date of Commission.

If the page says **This officer's WEF is already set**, it was dated before and is final.

## Batch/Signal Content {#appointment-batches screen=appointment.batches}

This page lists every appointment batch with its signal code, its status and how many officers have reported to the new ship.

![The batches](shot:appointment-batches-list)

### Read a batch {#appointment-read-batch needs="appointment.batches view"}

1. Open [Batch/Signal Content](#appointment/batches).
2. Narrow the list with **Branch**, **Rank**, **Signal Code** and **Batch No or Code**. Signal Code and batch number or code match exactly: `APPT-SM-ALL-ALL` finds that code's batches only.
3. Press a batch to see its officers with the Old Ship, the New Ship, Appointed As, the remark and the date reported.
4. Press **Print Batch Content** or **Export Excel** on that page.
5. Press **Print Summary** or **Export Excel** on the list to take every batch you see.

## Appointment History {#appointment-history screen=appointment.history}

This page shows every appointment of every officer, newest first: the batch (or **Provisional**) with its Signal Code, the New Ship with Appointed As and the ship the officer came from, the date reported and the status.

![Appointment History](shot:appointment-history-list)

### Read an officer's appointments {#appointment-read-history needs="appointment.history view"}

1. Open [Appointment History](#appointment/history).
2. Type two characters of a Service Number or name in **Officer** and press the officer. The list shows only that officer.
3. Clear the box to see everyone again.
4. Press **Print PDF** or **Export Excel**.

A date in the future reads **Scheduled**. A posting with no date yet reads **Pending**. If more than 2,000 appointments match, a message asks you to use the search first.

## Report {#appointment-report screen=appointment.report}

The Report lists every appointment with its WEF in the dates you choose, from the batches and the provisional appointments together. A WEF still to come is marked **Scheduled**. Pressing a row shows NAVPERS's eleven columns: batch (or Provisional), name, rank, sex, service number, present ship, DOJ, Signal Code, Appointed To, Appointed As and WEF.

![The Report](shot:appointment-report-page)

### Print the Report {#appointment-print-report needs="appointment.report view"}

1. Open [Report](#appointment/report).
2. Type dates in **From** and **To**, and a **Signal Code** if you want one signal.
3. Press **Print Report** for a PDF or **Export Excel** for a workbook.

```shot appointment-manning-list
open: #appointment/manning
as: admin
crop: #app-main
height: 520
marks:
  1: button "Print" | Print the requirement
  2: button "Add Requirement" | Add a line
```

```shot appointment-proposal-list
open: #appointment/proposal
as: admin
crop: #app-main
height: 520
marks:
  1: button "Create Appointment Batch" | Make a batch of the officers due
```

```shot appointment-create-batch
open: #appointment/proposal
as: admin
do:
  - click: button "Create Appointment Batch"
  - wait: button "Create Batch"
crop: modal
marks:
  1: button "Create Batch" | Make the batch
```

```shot appointment-review-page
open: #appointment/review
as: admin
crop: #app-main
height: 560
marks:
  1: role combobox "Batch Number" | Choose the batch
  2: button "Print Movement List" | Open the Movement List
```

```shot appointment-review-row
open: #appointment/review
as: admin
do:
  - click: css #app-main tbody tr, #app-main div.space-y-2 > button
  - wait: button "Edit Posting"
crop: modal
marks:
  1: button "Edit Posting" | Choose the New Ship and Appointed As
  2: button "Not Recommended" | Hold the officer back
```

```shot appointment-approval-list
open: #appointment/approval
as: admin
crop: #app-main
height: 480
```

```shot appointment-close-dialog
open: #appointment/review?batch=2
as: admin
do:
  - click: button "Close Batch"
  - wait: label "Signal Code"
crop: modal
marks:
  1: label "Signal Code" | The signal that authorises the appointment
  2: label "Close Date" | Today or earlier
```

```shot appointment-wef-list
open: #appointment/wef
as: admin
crop: #app-main
height: 520
marks:
  1: button "Set WEF for Department" | Date a whole department
```

```shot appointment-batches-list
open: #appointment/batches
as: admin
crop: #app-main
height: 480
```

```shot appointment-history-list
open: #appointment/history
as: admin
crop: #app-main
height: 520
marks:
  1: label "Officer" | Find one officer
  2: button "Print PDF" | Print the list
```

```shot appointment-report-page
open: #appointment/report
as: admin
crop: #app-main
height: 520
marks:
  1: button "Print Report" | Print the Report
  2: button "Export Excel" | The same rows as a workbook
```
