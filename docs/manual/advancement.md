---
title: Promotion
summary: Find who is due for the next rank, review and approve the batch, close it and enter the board date.
order: 60
module: promotion
---

Promotion promotes officers to the next rank. It works like the appointment cycle: a batch is made, reviewed, approved by each department and closed, and then the board's date makes the new rank take effect.

> **Important:** If your account is tied to a department, you see only that department's officers, batches and approvals.

## The Promotion Cycle {#advancement-cycle needs="promotion.due view"}

### Run a promotion batch from start to end {#advancement-whole-cycle needs="promotion.due view"}

1. {needs="promotion.due add"} Open [List Of Officers Due](#promotion/due) and make a batch. See [Make a promotion batch](#advancement-make-batch).
2. {needs="promotion.review edit"} Open [Update of List](#promotion/review) and check each officer. See [Review a batch](#advancement-review-batch).
3. {needs="promotion.approval approve"} Open [Approval](#promotion/approval) and approve each department. See [Approve a department](#advancement-approve-department).
4. {needs="promotion.review view"} On [Update of List](#promotion/review), close the batch with its Signal Code. See [Close a batch](#advancement-close-batch).
5. {needs="promotion.board edit"} Open [Report For Board](#promotion/board) and enter the board's date. See [Enter the board date](#advancement-set-date).
6. Open [Update New Promotions](#promotion/promoted) to read the result.

## List Of Officers Due {#advancement-due screen=promotion.due}

The page lists officers who are due for the next rank. **Months in Rank** is the time since the officer's **Seniority Date**, the date of the last promotion. The page only reads. The number of months is kept for each rank in [Settings](#admin/settings), under Promotion.

![Officers due for promotion](shot:advancement-due-list)

### Make a promotion batch {#advancement-make-batch needs="promotion.due add"}

1. Open [List Of Officers Due](#promotion/due).
2. Choose a **Branch**, **Specialisation** and **Current Rank** to narrow the list. Each has **All**.
3. Read the line above the list, for example **51 officers are due, 8 already in an open batch**.
4. Press **Create Promotion Batch**.
5. Read the dialog: the batch number, the filters and **Officers to Add**.
6. Press **Create Batch**.

A batch number looks like `APPTP-ME-ALL-ALL-000001`. An officer already in a batch is left out.

![Create Promotion Batch](shot:advancement-create-batch)

## Update of List {#advancement-review screen=promotion.review}

Pick a batch to see its officers with the months in rank and the new rank. The new rank is always the next rank: the system sets it, and nothing else can be chosen.

![Reviewing a batch](shot:advancement-review-page)

### Review a batch {#advancement-review-batch needs="promotion.review view"}

1. Open [Update of List](#promotion/review).
2. Choose the batch in **Batch Number**.
3. Press an officer.
4. {needs="promotion.review edit"} Press **Edit Remarks** to see the new rank and type **Remarks**. Press **Save**.
5. {needs="promotion.review edit"} Press **Not Recommended** to hold an officer back. Type the **Reason**, then press **Not Recommended** again. The row is struck out and the board list shows it. The officer is on the due list again next time.
6. {needs="promotion.review delete"} Press **Remove** to take the officer out of the batch.
7. {needs="promotion.review add"} Press **Add Personnel** to add an officer who is not on the due list. Find it in **Officer**: only officers who fit the batch are listed. Choose the **Reason**. When the reason is **Other**, type the **Remarks** too. Press **Add to Batch**.
8. Press **Print Board List** to open the list for the promotion board, or **Export Excel**.
9. {needs="promotion.review delete"} Press **Clear Batch** and confirm to remove every officer from the open batch.

If the page says an officer **is in the top rank and cannot be promoted**, there is no higher rank to give. Remove the row.

If the page says an officer **is now** at another rank, **no longer** the one it was, the officer changed rank after it was added. Remove the row and add the officer again.

## Approval {#advancement-approval screen=promotion.approval}

Each department approves its own officers. The page shows one row for each department with its total and its status.

### Approve a department {#advancement-approve-department needs="promotion.approval approve"}

1. Open [Approval](#promotion/approval).
2. Press the department.
3. Press **Approve Department**.
4. Type the **Approving Rank**, **Name** and **Appointment**.
5. Press **Approve**.

If the page says **This department has no officers in an open promotion batch to approve**, nothing is waiting for that department.

### Close a batch {#advancement-close-batch needs="promotion.review view"}

Closing needs the Close Promotion Batch privilege. The box above the list says whether the batch is ready: every department has approved.

![Closing a batch](shot:advancement-close-box)

1. Open [Update of List](#promotion/review) and choose the batch.
2. Press **Close Batch** in the box above the list.
3. Type the **Signal Code**, the signal that authorises it. A Signal Code is used once, by one batch or by provisional appointments.
4. Check the **Close Date**. It cannot be in the future or before the batch began.
5. Press **Close Batch** again.

If the box says **Not yet**, it names the departments still to approve. Without the privilege the box shows where the batch stands, with no button.

> **Important:** A closed batch is final and is never reopened. A correction is made on the officer's record.

## Report For Board {#advancement-board screen=promotion.board}

The board's approval date makes the new rank take effect. The officer's rank, the Seniority Date and the Promotion tab change at once. The date cannot be in the future, before the batch was closed, or before the officer's Seniority Date.

![Entering board dates](shot:advancement-board-list)

### Enter the board date {#advancement-set-date needs="promotion.board edit"}

1. Open [Report For Board](#promotion/board).
2. Choose a closed batch in **Batch Number**.
3. Press an officer, then press **Set Date**. Choose the **Board Approval Date** and save.
4. To date the whole batch, press **Set Date for Batch**, choose the **Board Approval Date** and press **Save Date**. Dates already entered stay as they are.

If the page says **Only a closed batch with its Signal Code gets board dates**, close the batch first.

## Update New Promotions {#advancement-promoted screen=promotion.promoted}

This page lists every promotion batch, its Signal Code and how many officers were promoted. An officer with no board date yet reads **Pending**.

### Read the promoted ranks {#advancement-read-promoted needs="promotion.promoted view"}

1. Open [Update New Promotions](#promotion/promoted).
2. Narrow the list with **Branch**, **Rank**, **Signal Code** and **Batch No or Code**. The Signal Code and the batch must match exactly.
3. Press a batch, then **Open Contents** to see its officers.
4. Press **Print Summary Report** for that batch, or **Print Summary Report** and **Export Excel** on the list.

## Excel Upload {#advancement-upload screen=promotion.upload}

This page loads past promotions for many officers from one workbook.

### Upload promoted ranks {#advancement-upload-rates needs="promotion.upload add"}

1. Open [Excel Upload](#promotion/upload).
2. Press **Download Template**. The columns are NAVPERS's twelve: id, Name, svcno, fromdate, Old_rank, New_rank, sex, decoration, signal, Appointment, doj and Remark.
3. Fill in one row for each promotion. **New_rank** must be the next rank after the record's, **fromdate** must come after the Seniority Date, and **signal** is required. Name, sex, Appointment and doj only warn when they differ from the record.
4. Press **Choose an .xlsx workbook** and pick the file.
5. Read the review. Every row is checked and each problem is named.
6. Press **Import**.

If the page says **Column ... was not found in row 1**, download the template again and copy your rows into it.

```shot advancement-due-list
open: #promotion/due
as: admin
crop: #app-main
height: 520
marks:
  1: button "Create Promotion Batch" | Make a batch
```

```shot advancement-create-batch
open: #promotion/due
as: admin
do:
  - click: button "Create Promotion Batch"
  - wait: button "Create Batch"
crop: modal
marks:
  1: button "Create Batch" | Make the batch
```

```shot advancement-review-page
open: #promotion/review
as: admin
crop: #app-main
height: 560
marks:
  1: role combobox "Batch Number" | Choose the batch
  2: button "Print Board List" | Open the board list
```

```shot advancement-close-box
open: #promotion/review
as: admin
crop: #app-main
height: 400
marks:
  1: button "Close Batch" | Close with the Signal Code
```

```shot advancement-board-list
open: #promotion/board
as: admin
crop: #app-main
height: 520
marks:
  1: button "Set Date for Batch" | Date the whole batch
```
