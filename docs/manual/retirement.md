---
title: Exit / Retirement
summary: Make a retirement proposal, process, close or re-engage each officer, print the forms, read the report and upload retirements.
order: 90
module: retirement
---

Exit / Retirement takes officers out of the service, or keeps them in it for longer. Its pages, in this order: List Of Officers Due, Data Processing, Retirement List, Retirement Report, Excel Upload, Print Service Details and Verification Forms. A proposal is a list of officers who are due. Each officer in it is processed with an exit type and an exit date.

## The Retirement Cycle {#retirement-cycle needs="retirement.due view"}

### Retire an officer from start to end {#retirement-whole-cycle needs="retirement.due view"}

1. {needs="retirement.due add"} Open [List Of Officers Due](#retirement/due) and make a proposal of the officers due. See [Make a proposal](#retirement-make-proposal).
2. {needs="retirement.process edit"} Process each officer on [Data Processing](#retirement/process). See [Process an officer](#retirement-process-officer).
3. {needs="retirement.list view"} Follow each officer on the [Retirement List](#retirement/list).
4. Print the officer's forms. See [Print service details](#retirement-print-service) and [Print a verification form](#retirement-print-form).
5. Read the [Retirement Report](#retirement/report).

## List Of Officers Due {#retirement-due screen=retirement.due}

The page lists the officers who are due, with the age and the years of service as coloured pills. An officer is due at the age, or after the years of service, set for the officer's rank in [Settings](#admin/settings). The years count from the **Date of Commission**; an officer with no Date of Commission counts from enlistment, marked **From enlistment**. **Due By** says which made the officer due. A **Pending case** pill marks an officer with a pending disciplinary case. The line above the list gives the rule, for example **Due at age 50 or after 20 years of service, for every rank**, and the amber and red bands for **Age** and **Service**; the **Settings** link opens the rule. The line over the list counts them, for example **55 officers are due, 5 already in a proposal**.

![Officers due for retirement](shot:retirement-due-list)

### Make a proposal {#retirement-make-proposal needs="retirement.due add"}

1. Open [List Of Officers Due](#retirement/due).
2. Narrow the list with **Service No or Name**, **Branch**, **Rank** and **Entry Mode**.
3. Press **Create Proposal**.
4. Read the dialog: the proposal number, the filters, **Officers to Add** and **Proposed By**.
5. Press **Create Proposal**. Data Processing opens with the new proposal.

A proposal number looks like `DIS-2026-0003`. Officers already in a proposal are left out. Creating a proposal changes nobody's record.

If the page says **There are no officers matching these filters**, change the filters.

A pending disciplinary case does not stop a proposal. The dialog says **This does not block the proposal**.

## Data Processing {#retirement-data-processing screen=retirement.process}

Data Processing lists the officers of the open proposals. Choose a **Proposal** to see only its officers. The bar shows how many have an exit type, for example **4 of 8 have an exit type**. An officer with a pending disciplinary case shows a **Pending case** pill.

![Data Processing](shot:retirement-process-list)

### Add an officer to a proposal {#retirement-add-officer needs="retirement.process add"}

1. Open [Data Processing](#retirement/process).
2. Press **Add Officer**.
3. Find the **Officer**. The dialog shows the officer's age and years of service, and says if the officer is not due.
4. Choose the **Proposal**, or a new one.
5. Press **Add Officer**.

An officer who is not due can still be proposed, for a medical discharge or a death. If the dialog says **This officer is already in proposal**, the officer cannot be added again.

### Process an officer {#retirement-process-officer needs="retirement.process edit"}

1. Open [Data Processing](#retirement/process).
2. Choose the **Proposal**.
3. Press an officer. Its dialog opens.
4. Press **Process**.
5. Choose the **Exit Type**.
6. Choose the **Exit Date**. It cannot be before the Date of Commission. A date after today is scheduled. The officer stays current until then.
7. Type the **Exit Reason**, up to 100 characters.
8. Type **Approved By** if it applies.
9. Add a **Comment** if you need one.
10. Choose the **Status**: **Pending** keeps it open, **Closed** is final.
11. Press **Save**.

![Processing an officer](shot:retirement-process-dialog)

If the dialog says **This officer has a pending disciplinary case. Nothing blocks the proposal.**, press **Open Pending Cases** to read it first. The case does not stop the retirement. It is a warning.

When you close with an exit date of today or earlier, the officer becomes a former officer at once, its posting ends on the exit date, and its user account is turned off and signed out. A later exit date shows as **Scheduled**, and the system makes the change on that day. Closing also cancels any posting or promotion of the officer that is dated on or after the exit date.

> **Important:** A closed retirement is final. A scheduled or closed retirement cannot be changed or removed.

### Re-engage an officer {#retirement-re-engage needs="retirement.process edit"}

1. Press the officer on [Data Processing](#retirement/process).
2. Press **Re-engage**.
3. Choose the **Re-engagement Date** and the **Period (Months)**, and type **Approved By**.
4. Press **Re-engage**.

The officer stays current, and leaves the due list while the period runs. Its record shows **Re-engaged to dd/mm/yyyy**.

### Remove an officer from a proposal {#retirement-remove-officer needs="retirement.process delete"}

1. Press the officer.
2. Press **Remove**.
3. Press **Remove Officer** to confirm.

The officer stays current and can be proposed again later.

## Retirement List {#retirement-list screen=retirement.list}

The Retirement List shows every officer processed from a proposal or an upload. **Processed** has an exit type and is not closed yet. **Scheduled** is closed and leaves on the exit date. **Closed** has left. **Re-engaged** stays current. The three figures, **Waiting To Close**, **Retired And Scheduled** and **Re-engaged**, count them. A processed officer still to leave reads **To leave** and the date.

![The Retirement List](shot:retirement-list-page)

### Follow the retirements {#retirement-read-list needs="retirement.list view"}

1. Open [Retirement List](#retirement/list).
2. Narrow it with **Service No or Name**, **Status**, **Exit Type**, **Rank** or **Proposal**.
3. Press an officer to read the details. {needs="retirement.process edit"} Press **Process** to finish a **Processed** officer on Data Processing.
4. Press **Export Excel** for the list as a workbook.

## Retirement Report {#retirement-report screen=retirement.report}

The report lists closed retirements and re-engagements.

![The Retirement Report](shot:retirement-report-page)

### Read and print the report {#retirement-read-report needs="retirement.report view"}

1. Open [Retirement Report](#retirement/report).
2. Choose **Exit From**, **Exit To**, **Exit Type**, **Rank** and **Branch**.
3. Read the three figures: **Retirements**, **Scheduled** and **Re-engagements**.
4. Press **Print PDF** or **Export Excel**.

## Excel Upload {#retirement-upload screen=retirement.upload}

Excel Upload closes many retirements from one workbook: NAVPERS's template, or the old NAVPERS sheet. The page has three steps: the template, the file, then the review.

![Excel Upload for retirements](shot:retirement-upload-page)

### Upload retirements {#retirement-upload-rows needs="retirement.upload add"}

1. Open [Excel Upload](#retirement/upload).
2. Press **Download Template**. The columns are Service No, Exit Type, Exit Date, Authority, Approved By and Comment. Press **Columns** to see them with the old sheet's headers.
3. Fill in one row for each officer.
4. Press **Choose an .xlsx workbook** and pick the file.
5. Read the review. Every row is read first: **Ready**, **With Warnings**, **Skipped** and **Errors**. Each row to check is listed with its reason.
6. Press **Import**.

The old NAVPERS sheet is read as it is. Its **svcno**, **exittype**, **WEF**, **authority**, **approvedby** and **comment** stand for the template's columns. Its **name**, **title**, **sex**, **presentship**, **DOJ** and **entrymode** are checked against the officer's record: a difference only warns, and the record is kept. **dischargeid** names the row in the list of rows to check.

Officers already in a proposal, already retired, or repeated in the file are skipped. The rest are closed, or scheduled by their exit date, together, and show on the Retirement List.

## Print Service Details {#retirement-service screen=retirement.service}

This page prints the service details of one officer, current or former, with the Rank History: each rank held, from when to when.

### Print service details {#retirement-print-service needs="retirement.service view"}

1. Open [Print Service Details](#retirement/service).
2. Type two characters of the Service Number or name in **Service No or Name**. Current and former officers are found.
3. Press the officer in the suggestions under the field. The page shows the Date of Commission, the years of service, the age and the status. **Search** looks again; **Reset** clears the field.
4. Press **Print Service Details**, or **Print Profile** for the Nigerian Navy Officers Profile. It opens in the preview.
5. Press **Download PDF** or **Print**.

## Verification Forms {#retirement-forms screen=retirement.forms}

This page opens the Re-engagement Verification, the Retirement Routine and the Engagement Form for an officer.

### Print a verification form {#retirement-print-form needs="retirement.forms view"}

1. Open [Verification Forms](#retirement/forms).
2. Type two characters of the Service Number or name in **Service No or Name**, then press the officer in the suggestions.
3. Press **Preview** on the form you need: **Re-engagement Verification**, **Retirement Routine** or **Engagement Form**.
4. Read it in the preview. Press **Download PDF** or **Print**.

A form that has no source for this officer is turned off, and the page says why. The Re-engagement Verification needs a re-engagement, and the Retirement Routine a retirement on file.

![Verification Forms for an officer](shot:retirement-forms-page)

```shot retirement-due-list
open: #retirement/due
as: admin
crop: #app-main
height: 520
marks:
  1: button "Create Proposal" | Make a proposal
```

```shot retirement-process-dialog
open: #retirement/process
as: admin
do:
  - click: css #app-main tbody tr, #app-main div.space-y-2 > button
  - click: button "Process"
  - wait: button "Save"
crop: modal
marks:
  1: role combobox "-- Select Exit Type --" | The way the officer leaves
```

```shot retirement-report-page
open: #retirement/report
as: admin
crop: #app-main
height: 560
marks:
  1: button "Print PDF" | Print the report
```

```shot retirement-process-list
open: #retirement/process
as: admin
crop: #app-main
height: 520
marks:
  1: button "Add Officer" | Add an officer to a proposal
  2: text "4 of 8 have an exit type" | How many are processed
```

```shot retirement-list-page
open: #retirement/list
as: admin
crop: #app-main
height: 560
marks:
  1: button "Export Excel" | The list as a workbook
```

```shot retirement-upload-page
open: #retirement/upload
as: admin
crop: #app-main
height: 760
marks:
  1: button "Download Template" | The template's six columns
  2: button "Columns" | The columns beside the old sheet's headers
```

```shot retirement-forms-page
open: #retirement/forms
as: admin
do:
  - fill: label "Service No or Name" = NN/0079
  - click: css [data-officer="NN/0079"]
  - wait: heading "Engagement Form"
crop: #app-main
height: 640
marks:
  1: label "Service No or Name" | Find the officer
  2: heading "Retirement Routine" | A form with no source says why
```
