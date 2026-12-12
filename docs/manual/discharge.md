---
title: Exit / Retirement
summary: Make a retirement proposal, process, close or re-engage each officer, print the forms, read the report and upload retirements.
order: 90
module: retirement
---

Exit / Retirement takes officers out of the service, or keeps them in it for longer. A proposal is a list of officers who are due. Each officer in it is processed with an exit type and an exit date.

## The Retirement Cycle {#discharge-cycle needs="retirement.process view"}

### Retire an officer from start to end {#discharge-whole-cycle needs="retirement.process view"}

1. {needs="retirement.process add"} Open [List Of Officers Due](#retirement/process) and make a proposal of the officers due. See [Make a proposal](#discharge-make-proposal).
2. {needs="retirement.process edit"} Process each officer. See [Process an officer](#discharge-process-rating).
3. Print the officer's forms. See [Print service details](#discharge-print-service) and [Print a verification form](#discharge-print-form).
4. Read the [Discharge Report](#retirement/report).

## List Of Officers Due {#discharge-process screen=retirement.process}

The page has two tabs: **Due for Retirement** and **Proposals**.

**Due for Retirement** lists the officers who are due, with the age and the years of service as coloured pills. A **Pending case** pill marks an officer with a pending disciplinary case. The page only reads. The age and the years are kept in [Settings](#admin/settings).

![Officers due for retirement](shot:discharge-due-list)

### Make a proposal {#discharge-make-proposal needs="retirement.process add"}

1. Open [List Of Officers Due](#retirement/process).
2. Narrow the list with **Service No or Name**, **Branch**, **Rank** and **Entry Mode**.
3. Press **Create Proposal**.
4. Read the dialog: the proposal number, the filters, **Officers to Add** and **Proposed By**.
5. Press **Create Proposal**.

A proposal number looks like `DIS-2026-0003`. Officers already in a proposal are left out. Creating a proposal changes nobody's record.

If the page says **There are no officers matching these filters**, change the filters.

### Add an officer to a proposal {#discharge-add-rating needs="retirement.process add"}

1. Press the **Proposals** tab, then **Add Officer** at the top.
2. Find the **Officer**.
3. Choose the **Proposal**.
4. Press **Add Officer**.

If the page says **This officer is already in a proposal or has been retired**, the officer cannot be added again.

### Process an officer {#discharge-process-rating needs="retirement.process edit"}

1. Press the **Proposals** tab.
2. Choose the **Proposal**.
3. Press an officer. Its dialog opens.
4. Press **Process**.
5. Choose the **Exit Type**.
6. Choose the **Exit Date**. A date after today is scheduled. The officer stays current until then.
7. Type the **Exit Reason**, up to 100 characters.
8. Type **Approved By** if it applies.
9. Add a **Comment** if you need one.
10. Choose the **Status**: **Pending** keeps it open, **Closed** is final.
11. Press **Save**.

![Processing an officer](shot:discharge-process-dialog)

If the dialog says **This officer has 1 pending disciplinary case(s). Nothing blocks retirement; review them before processing.**, press **Open Pending Cases** to read them first. The case does not stop the retirement. It is a warning.

When you close with an exit date of today or earlier, the officer becomes a former officer at once, its posting ends on the exit date, and its user account is turned off and signed out. A later exit date shows as **Scheduled**, and the system makes the change on that day. Closing also cancels any posting or promotion of the officer that is dated on or after the exit date.

> **Important:** A closed retirement is final. A scheduled or closed retirement cannot be changed or removed.

### Re-engage an officer {#discharge-re-engage needs="retirement.process edit"}

1. Press the officer in the **Proposals** tab.
2. Press **Re-engage**.
3. Choose the **Period (Months)**.
4. Press **Save**.

The officer stays current, and leaves the due list while the period runs. Its record shows **Re-engaged to dd/mm/yyyy**.

### Remove an officer from a proposal {#discharge-remove-rating needs="retirement.process delete"}

1. Press the officer.
2. Press **Remove**.
3. Press **Remove Officer** to confirm.

The officer stays current and can be proposed again later.

## Print Service Details {#discharge-service screen=retirement.service}

This page prints the personnel details sheet of one officer, current or former.

### Print service details {#discharge-print-service needs="retirement.service view"}

1. Open [Print Service Details](#retirement/service).
2. Type two characters of the Service Number or name in **Service No or Name**.
3. Press the officer.
4. Press the print button. The Personnel Details sheet opens in the preview.
5. Press **Download PDF** or **Print**.

## Verification Forms {#discharge-forms screen=retirement.forms}

This page opens the Re-engagement Verification, the Retirement Routine and the Engagement Form for an officer.

### Print a verification form {#discharge-print-form needs="retirement.forms view"}

1. Open [Verification Forms](#retirement/forms).
2. Find the officer.
3. Press the form you need.
4. Read it in the preview. Press **Download PDF** or **Print**.

A form that has no source for this officer is turned off, and the page says why.

## Discharge Report {#discharge-report screen=retirement.report}

The report lists closed retirements and re-engagements.

![The Discharge Report](shot:discharge-report-page)

### Read and print the report {#discharge-read-report needs="retirement.report view"}

1. Open [Discharge Report](#retirement/report).
2. Choose **Exit From**, **Exit To**, **Exit Type**, **Rank** and **Branch**.
3. Read the three figures: **Retirements**, **Scheduled** and **Re-engagements**.
4. Press **Print PDF** or **Export Excel**.

## Excel Upload {#discharge-upload screen=retirement.upload}

Excel Upload closes many retirements from one workbook.

### Upload retirements {#discharge-upload-rows needs="retirement.upload add"}

1. Open [Excel Upload](#retirement/upload).
2. Press **Download Template**. The columns are Service No, Exit Type, Exit Date, Authority, Approved By and Comment.
3. Fill in one row for each officer.
4. Press **Choose an .xlsx workbook** and pick the file.
5. Read the review. Every row is read first and each problem row is listed.
6. Press **Import**.

Officers already in a proposal, already retired, or repeated in the file are skipped. The rest are closed, or scheduled by their exit date, together.

```shot discharge-due-list
open: #retirement/process
as: admin
crop: #app-main
height: 520
marks:
  1: button "Create Proposal" | Make a proposal
```

```shot discharge-process-dialog
open: #retirement/process
as: admin
do:
  - click: tab "Proposals 5"
  - click: css #app-main tbody tr, #app-main div.space-y-2 > button
  - click: button "Process"
  - wait: button "Save"
crop: modal
marks:
  1: role combobox "-- Select Exit Type --" | The way the officer leaves
```

```shot discharge-report-page
open: #retirement/report
as: admin
crop: #app-main
height: 560
marks:
  1: button "Print PDF" | Print the report
```
