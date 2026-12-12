---
title: Appointment
summary: Move officers between ships. Make an appointment batch, review it, approve it, close it and date each posting.
order: 30
module: appointment
---

Appointment moves officers from one ship or unit to another. The work goes through a cycle, one page for each stage:

1. **List Of Officers Due** shows who is due and makes a batch.
2. **Movement Of Officers** is where you choose each officer's new ship.
3. **Approval** is where each department approves its part.
4. **Close** closes the batch with its authority.
5. **Update New Appointment** gives each posting its date, and the officer moves on that date.

**Update Manning Requirement**, **Batch/Signal Content**, **Appointment History** and **Appointment Report** help you plan and read the results.

> **Important:** If your account is tied to a department, you see only that department's officers, batches and approvals.

## The Appointment Cycle {#drafting-cycle needs="appointment.proposal view"}

The stages in order, from the first list to the last date.

### Run an appointment from start to end {#drafting-whole-cycle needs="appointment.proposal view"}

1. Open [List Of Officers Due](#appointment/proposal) to see who is due.
2. {needs="appointment.proposal add"} Press **Create Appointment Batch** and confirm. See [Make an appointment batch](#drafting-make-batch).
3. Open [Movement Of Officers](#appointment/review).
4. {needs="appointment.review edit"} Choose the proposed ship of each officer. See [Review a batch](#drafting-review-batch).
5. {needs="appointment.approval approve"} Open [Approval](#appointment/approval) and approve each department. See [Approve a department](#drafting-approve-department).
6. {needs="appointment.close edit"} Open [Close](#appointment/close) and close the batch with its authority. See [Close a batch](#drafting-close-batch).
7. {needs="appointment.wef edit"} Open [Update New Appointment](#appointment/wef) and date each posting. See [Set the WEF](#drafting-set-wef).
8. Open [Batch/Signal Content](#appointment/batches) to see how many officers have reported.

## Update Manning Requirement {#drafting-manning screen=appointment.manning}

The manning requirement says how many officers of each rank and specialisation a ship or unit needs. The page shows **Required**, **Aboard** (the officers posted there now) and the **Difference**. It only advises. It never stops an appointment.

![The manning requirement](shot:drafting-manning-list)

### Add a requirement {#drafting-add-requirement needs="appointment.manning add"}

1. Open [Update Manning Requirement](#appointment/manning).
2. Press **Add Requirement**.
3. Choose the **Ship or Unit**, the **Rank** and the **Specialisation**.
4. Type the **Quantity**, from 1 to 99.
5. Press **Add Requirement** in the dialog.

If the page says the requirement already exists, the ship has a line for that rank and specialisation. Edit that line instead.

### Change or remove a requirement {#drafting-edit-requirement needs="appointment.manning edit"}

1. Press the line in the list.
2. Press **Edit**, change the **Quantity** and save.
3. {needs="appointment.manning delete"} Press **Delete** and confirm to remove the line.

### Print the requirement {#drafting-print-requirement needs="appointment.manning view"}

1. Press **Print** at the top.
2. Choose one ship or all ships.
3. The Manning Requirement Report opens in the preview. Press **Download** or **Print**.

## List Of Officers Due {#drafting-proposal screen=appointment.proposal}

This page lists the officers who are due for an appointment. An officer is due after a set number of months on a ship. The number is kept in [Settings](#admin/settings). The **On Ship** column shows the months, as a coloured pill: green is newly due, amber has waited longer and red is long overdue. The colours only guide your order of work.

![Officers due for an appointment](shot:drafting-proposal-list)

### Make an appointment batch {#drafting-make-batch needs="appointment.proposal add"}

1. Open [List Of Officers Due](#appointment/proposal).
2. Choose a **Branch**, **Specialisation** and **Rank** to narrow the list. Each has **All**. The list only reads.
3. Read the line above the list, for example **63 officers are due, 12 already in a batch**.
4. Press **Create Appointment Batch**.
5. Read the dialog: the batch number, your filters and **Officers to Add**.
6. Press **Create Batch**.

A batch number looks like `DOD-LG-ALL-ALL-000001`. If an open batch with the same filters exists, the officers are added to it. An officer already in a batch is left out, and the dialog says how many.

If the page says **Nobody on this list can be added**, everyone due is already in a batch, or nobody is due. Review that batch, or change the filters.

![The Create Appointment Batch dialog](shot:drafting-create-batch)

## Movement Of Officers {#drafting-review screen=appointment.review}

Here you choose where each officer goes. Pick a batch at the top. The page shows the batch, its progress and its officers.

![Reviewing a batch](shot:drafting-review-page)

### Review a batch {#drafting-review-batch needs="appointment.review view"}

1. Open [Movement Of Officers](#appointment/review).
2. Choose the batch in **Batch Number**.
3. Read **Progress**. It says how many officers have a proposed ship.
4. Press an officer. Its dialog opens.
5. {needs="appointment.review edit"} Press **Edit Posting**. Choose the proposed ship, the vice or deployment if it applies, and a remark. Press **Save**.
6. Read **Manning at the Proposed Ship** in the dialog. It says, for example, **Needs 1, will have 1**. Beside the ship in the list, a pill says **Over by 1** or **Under by 1**. This advises only.
7. {needs="appointment.review edit"} Press **Not Recommended** to hold an officer back. Type the **Reason**, then press **Not Recommended** again. The row is struck out and the Appointment Form shows it struck out.
8. {needs="appointment.review delete"} Press **Remove** to take the officer out of the batch.

If the page says **This officer is not recommended. Remove the row, or add the officer again.**, an officer you held back cannot be given a ship. Remove it, or add it again.

![An officer in the batch](shot:drafting-review-row)

### Add an officer to a batch {#drafting-add-personnel needs="appointment.review add"}

1. Press **Add Personnel**.
2. Find the officer in **Officer**. Type two characters of the Service Number or name, then press the officer.
3. Type a **Request** if there is one.
4. Press **Add to Batch**.

An officer already in a batch cannot be added.

### Print or export the appointment {#drafting-print-draft needs="appointment.review view"}

1. Press **Print Appointment** to open the Appointment Form in the preview.
2. Press **Export Excel** to save the batch as a workbook.

### Clear a batch {#drafting-clear-batch needs="appointment.review delete"}

1. Press **Clear Appointment**.
2. Read the question and confirm.

> **Important:** Clear Appointment removes every officer from the open batch. Use it only when the whole batch was made by mistake.

## Approval {#drafting-approval screen=appointment.approval}

Each department approves its own officers. The page shows one row for each department with its total and its status, **Waiting** or **Approved**.

![Approval by department](shot:drafting-approval-list)

### Approve a department {#drafting-approve-department needs="appointment.approval approve"}

1. Open [Approval](#appointment/approval).
2. Press the department. Its dialog shows the totals by rank and each officer with the ship.
3. Press **Approve Department**.
4. Type the **Approving Rank**, **Name** and **Appointment** of the officer who approves.
5. Press **Approve**.

If the page says **This department has no officers in an open batch to approve**, there is nothing waiting for that department.

### Export the approval lists {#drafting-export-approval needs="appointment.approval view"}

1. Press **Export Excel All Departments** at the top, or **Export Excel** in a department's dialog.

## Close {#drafting-close screen=appointment.close}

Closing ends the review. The page shows each batch and whether it is **Ready**. A batch is ready when every officer has a proposed ship and every department has approved.

![Batches ready to close](shot:drafting-close-list)

### Close a batch {#drafting-close-batch needs="appointment.close edit"}

1. Open [Close](#appointment/close).
2. Press a batch that says **Ready**. Its dialog shows the readiness checks.
3. Press **Close Appointment**.
4. Type the **Authority**, the signal that authorises the appointment. Each authority is used once.
5. Type the **Close Date**. It cannot be in the future or before the batch began.
6. Press **Close Appointment** again.

If the page says **This batch cannot be closed yet**, the dialog lists what is missing: a ship, or a department's approval. Finish that and try again.

> **Important:** A closed batch is final and is never reopened. A correction is made on the officer's record, and the Audit Trail keeps it.

![The close dialog](shot:drafting-close-dialog)

## Update New Appointment {#drafting-wef screen=appointment.wef}

WEF is the date a posting takes effect. An officer moves to the new ship on that date. A date today or earlier moves the officer at once. A later date is scheduled, and the system moves the officer on that day.

![Dating a batch's postings](shot:drafting-wef-list)

### Set the WEF {#drafting-set-wef needs="appointment.wef edit"}

1. Open [Update New Appointment](#appointment/wef).
2. Choose a closed batch in **Batch Number**.
3. Press an officer.
4. Press **Set WEF**, choose the date and save.

To date a whole department: press **Set WEF for Department**, choose the **Department**, choose the **WEF Date** and press **Save WEF**. The date cannot be before the authority's date. Officers with no proposed ship are left out.

If the page says **This officer's WEF is already set**, it was dated before and is final.

## Batch/Signal Content {#drafting-batches screen=appointment.batches}

This page lists every appointment batch with its signal code, its status and how many officers have reported to the new ship.

![The batches](shot:drafting-batches-list)

### Read a batch {#drafting-read-batch needs="appointment.batches view"}

1. Open [Batch/Signal Content](#appointment/batches).
2. Narrow the list with **Branch**, **Rank**, **Signal Code** and **Batch No**.
3. Press a batch to see its officers with the old ship, the new ship and the date reported.
4. Press **Print Appointment Report** or **Export Excel** on that page.
5. Press **Print Summary** or **Export Excel** on the list to take every batch you see.

## Appointment History {#drafting-history screen=appointment.history}

This page shows every appointment of every officer, newest first, with the old and new ship, the date reported and the batch number.

### Read an officer's appointments {#drafting-read-history needs="appointment.history view"}

1. Open [Appointment History](#appointment/history).
2. Type two characters of a Service Number or name in **Officer** and press the officer. The list shows only that officer.
3. Clear the box to see everyone again.
4. Press **Print PDF** or **Export Excel**.

A date in the future reads **Scheduled**. A posting with no date yet reads **Pending**. If more than 2,000 appointments match, a message asks you to use the search first.

## Appointment Report {#drafting-report screen=appointment.report}

The Appointment Report lists every posting that has reported, by WEF.

### Print the Appointment Report {#drafting-print-report needs="appointment.report view"}

1. Open [Appointment Report](#appointment/report).
2. Choose a **Specialisation**, an **Authority**, and dates in **From** and **To**.
3. Press **Print Report** for a PDF or **Export Excel** for a workbook.

```shot drafting-manning-list
open: #appointment/manning
as: admin
crop: #app-main
height: 520
marks:
  1: button "Print" | Print the requirement
  2: button "Add Requirement" | Add a line
```

```shot drafting-proposal-list
open: #appointment/proposal
as: admin
crop: #app-main
height: 520
marks:
  1: button "Create Appointment Batch" | Make a batch of the officers due
```

```shot drafting-create-batch
open: #appointment/proposal
as: admin
do:
  - click: button "Create Appointment Batch"
  - wait: button "Create Batch"
crop: modal
marks:
  1: button "Create Batch" | Make the batch
```

```shot drafting-review-page
open: #appointment/review
as: admin
crop: #app-main
height: 560
marks:
  1: role combobox "Batch Number" | Choose the batch
  2: button "Print Appointment" | Open the Appointment Form
```

```shot drafting-review-row
open: #appointment/review
as: admin
do:
  - click: css #app-main tbody tr, #app-main div.space-y-2 > button
  - wait: button "Edit Posting"
crop: modal
marks:
  1: button "Edit Posting" | Choose the proposed ship
  2: button "Not Recommended" | Hold the officer back
```

```shot drafting-approval-list
open: #appointment/approval
as: admin
crop: #app-main
height: 480
```

```shot drafting-close-list
open: #appointment/close
as: admin
crop: #app-main
height: 380
```

```shot drafting-close-dialog
open: #appointment/close
as: admin
do:
  - click: text "DOD-ME-ALL-ALL-000001"
  - click: button "Close Appointment"
  - wait: label "Authority"
crop: modal
marks:
  1: label "Authority" | The signal that authorises the appointment
  2: label "Close Date" | Today or earlier
```

```shot drafting-wef-list
open: #appointment/wef
as: admin
crop: #app-main
height: 520
marks:
  1: button "Set WEF for Department" | Date a whole department
```

```shot drafting-batches-list
open: #appointment/batches
as: admin
crop: #app-main
height: 480
```
