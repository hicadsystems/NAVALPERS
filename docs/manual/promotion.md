---
title: Promotion
summary: Find who is due for the next rank, review and approve the batch, close it and enter the board date.
order: 60
module: promotion
---

Promotion promotes officers to the next rank. It works like the appointment cycle: a batch is made, reviewed, approved by each department and closed, and then the board's date makes the new rank take effect.

> **Important:** If your account is tied to a department, you see only that department's officers, batches and approvals.

## The Promotion Cycle {#promotion-cycle needs="promotion.due view"}

### Run a promotion batch from start to end {#promotion-whole-cycle needs="promotion.due view"}

1. {needs="promotion.due add"} Open [List Of Officers Due](#promotion/due) and make a batch. See [Make a promotion batch](#promotion-make-batch).
2. {needs="promotion.review edit"} Open [Update of List](#promotion/review) and check each officer. See [Review a batch](#promotion-review-batch).
3. {needs="promotion.approval approve"} Open [Approval](#promotion/approval) and approve each department. See [Approve a department](#promotion-approve-department).
4. {needs="promotion.review view"} On [Update of List](#promotion/review), close the batch with its Signal Code. See [Close a batch](#promotion-close-batch).
5. {needs="promotion.board edit"} Open [Report For Board](#promotion/board) and enter the board's date. See [Enter the board date](#promotion-set-date).
6. Open [Update New Promotions](#promotion/promoted) to read the result.

## List Of Officers Due {#promotion-due screen=promotion.due}

The page lists officers who are due for the next rank. **Months in Rank** is the time since the officer's **Seniority Date**, the date of the last promotion. The page only reads. The line above the filters says how many months make an officer due, for example **Due after 48 months in rank, counted from the Seniority Date**, with the colours of **Months in Rank**: **Up to 50**, **51 to 54** and **Above 54**. The number of months is kept for each rank in [Settings](#admin/settings), under Promotion; the **Settings** link opens it.

![Officers due for promotion](shot:promotion-due-list)

### Make a promotion batch {#promotion-make-batch needs="promotion.due add"}

1. Open [List Of Officers Due](#promotion/due).
2. Choose a **Branch**, **Specialisation** and **Current Rank** to narrow the list. Each has **All**.
3. Read the line above the list, for example **58 officers are due, 8 already in an open batch**.
4. Press **Create Promotion Batch**.
5. Read the dialog: the batch number, the filters and **Officers to Add**.
6. Press **Create Batch**.

A batch number looks like `APPTP-ME-ALL-ALL-000001`. An officer already in a batch is left out.

![Create Promotion Batch](shot:promotion-create-batch)

## Update of List {#promotion-review screen=promotion.review}

Pick a batch to see its officers with the months in rank and the new rank. The new rank is always the next rank: the system sets it, and nothing else can be chosen.

![Reviewing a batch](shot:promotion-review-page)

### Review a batch {#promotion-review-batch needs="promotion.review view"}

1. Open [Update of List](#promotion/review).
2. Choose the batch in **Batch Number**.
3. Press an officer. The panel shows the officer, the months in rank, the new rank, the reason and any approval. **Open Record** opens the officer's record.
4. {needs="promotion.review edit"} Press **Edit Remarks** to see the new rank and type **Remarks**. Press **Save**.
5. {needs="promotion.review edit"} Press **Not Recommended** to hold an officer back. Type the **Reason**, then press **Not Recommended** again. The row is struck out and the board list shows it. The officer is on the due list again next time.
6. {needs="promotion.review delete"} Press **Remove** to take the officer out of the batch.
7. {needs="promotion.review add"} Press **Add Personnel** to add an officer who is not on the due list. Find it in **Officer**: only officers who fit the batch are listed. Choose the **Reason**. When the reason is **Other**, type the **Remarks** too. Press **Add to Batch**.
8. Press **Print Board List** to open the list for the promotion board, or **Export Excel**.
9. {needs="promotion.review delete"} Press **Clear Batch** and confirm to remove every officer from the open batch.

If the page says an officer **is in the top rank and cannot be promoted**, there is no higher rank to give. Remove the row.

If the page says an officer **is now** at another rank, **no longer** the one it was, the officer changed rank after it was added. Remove the row and add the officer again.

## Approval {#promotion-approval screen=promotion.approval}

Each department approves its own officers. The page shows how many departments there are, how many approved and how many are waiting, then one row for each department with its total, its status and who approved it. Pressing a row shows the officers by new rank. **Export Excel All Departments** saves the list as a workbook.

![Approval](shot:promotion-approval-list)

### Approve a department {#promotion-approve-department needs="promotion.approval approve"}

1. Open [Approval](#promotion/approval).
2. Press the department.
3. Press **Approve Department**.
4. Type the **Approving Rank**, **Name** and **Appointment**.
5. Press **Approve**.

If the page says **This department has no officers in an open promotion batch to approve**, nothing is waiting for that department.

### Close a batch {#promotion-close-batch needs="promotion.review view"}

Closing needs the Close Promotion Batch privilege. The box above the list says whether the batch is ready: every department has approved. A ready batch reads **Approved: ready to close**.

![Closing a batch](shot:promotion-close-box)

1. Open [Update of List](#promotion/review) and choose the batch.
2. Press **Close Batch** in the box above the list.
3. Type the **Signal Code**, the signal that authorises it. A Signal Code is used once, by one batch or by provisional appointments.
4. Check the **Close Date**. It cannot be in the future or before the batch began.
5. Press **Close Batch** again.

If the box says **Not yet**, it names what is still missing, such as the departments still to approve. Without the privilege the box shows where the batch stands, with no button.

> **Important:** A closed batch is final and is never reopened. A correction is made on the officer's record.

## Report For Board {#promotion-board screen=promotion.board}

The page is headed **Returns From Promotion Board**. The board's approval date makes the new rank take effect. The officer's rank, the Seniority Date and the Promotion tab change at once. The date cannot be in the future, before the batch was closed, or before the officer's Seniority Date.

![Entering board dates](shot:promotion-board-list)

### Enter the board date {#promotion-set-date needs="promotion.board edit"}

1. Open [Report For Board](#promotion/board).
2. Choose a closed batch in **Batch Number**.
3. Press an officer, then press **Set Date** in the panel. Choose the **Board Approval Date** and save.
4. To date the whole batch, press **Set Date for Batch**, choose the **Board Approval Date** and press **Save Date**. Dates already entered stay as they are.

If the page says **Only a closed batch with its Signal Code gets board dates**, close the batch first.

## Update New Promotions {#promotion-promoted screen=promotion.promoted}

The page is headed **Promotion Summary Report**. It lists every promotion batch with its Signal Code, its status and how many officers were promoted, for example **0 of 3**. An officer with no board date yet reads **Pending**.

![Promotion Summary Report](shot:promotion-summary-list)

### Read the promoted ranks {#promotion-read-promoted needs="promotion.promoted view"}

1. Open [Update New Promotions](#promotion/promoted).
2. Narrow the list with **Branch**, **Rank**, **Signal Code** and **Batch No or Code**. The Signal Code and the batch must match exactly.
3. Press a batch, then **Open Contents** to see its officers.
4. Press **Print Summary Report** for that batch, or **Print Summary Report** and **Export Excel** on the list.

## Excel Upload {#promotion-upload screen=promotion.upload}

This page loads past promotions for many officers from one workbook, in three steps on the page: the template, the file, then the review.

![Excel Upload for promotions](shot:promotion-upload-page)

### Upload promoted ranks {#promotion-upload-ranks needs="promotion.upload add"}

1. Open [Excel Upload](#promotion/upload).
2. Press **Download Template**. The columns are NAVPERS's twelve: id, Name, svcno, fromdate, Old_rank, New_rank, sex, decoration, signal, Appointment, doj and Remark.
3. Fill in one row for each promotion. **New_rank** must be the next rank after the record's, **fromdate** must come after the Seniority Date, and **signal** is required. Name, sex, Appointment and doj only warn when they differ from the record.
4. Press **Choose a Workbook** and pick the file. Only .xlsx is taken.
5. Read the review under **Review and Import**. Every row is checked and each problem is named.
6. Press **Import**.

If the page says **Column ... was not found in row 1**, download the template again and copy your rows into it.

```shot promotion-due-list
open: #promotion/due
as: admin
crop: #app-main
height: 520
marks:
  1: button "Create Promotion Batch" | Make a batch
```

```shot promotion-create-batch
open: #promotion/due
as: admin
do:
  - click: button "Create Promotion Batch"
  - wait: button "Create Batch"
crop: modal
marks:
  1: button "Create Batch" | Make the batch
```

```shot promotion-review-page
open: #promotion/review
as: admin
crop: #app-main
height: 560
marks:
  1: role combobox "Batch Number" | Choose the batch
  2: button "Print Board List" | Open the board list
```

```shot promotion-close-box
open: #promotion/review
as: admin
crop: #app-main
height: 400
marks:
  1: button "Close Batch" | Close with the Signal Code
```

```shot promotion-board-list
open: #promotion/board
as: admin
crop: #app-main
height: 520
marks:
  1: button "Set Date for Batch" | Date the whole batch
```

```shot promotion-approval-list
open: #promotion/approval
as: admin
crop: #app-main
height: 520
marks:
  1: button "Export Excel All Departments" | Save the list as a workbook
```

```shot promotion-summary-list
open: #promotion/promoted
as: admin
crop: #app-main
height: 520
marks:
  1: button "Print Summary Report" | Print the summary
  2: button "Export Excel" | The same list as a workbook
```

```shot promotion-upload-page
open: #promotion/upload
as: admin
crop: #app-main
height: 760
marks:
  1: button "Download Template" | The twelve columns
  2: css [data-choose-file] | Pick the filled workbook
```
