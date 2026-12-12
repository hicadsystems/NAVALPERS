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
2. {needs="promotion.review edit"} Open [Update of List](#promotion/review) and set each officer's new rank. See [Review a batch](#advancement-review-batch).
3. {needs="promotion.approval approve"} Open [Approval](#promotion/approval) and approve each department. See [Approve a department](#advancement-approve-department).
4. {needs="promotion.close edit"} Open [Close](#promotion/close) and close the batch with its authority. See [Close a batch](#advancement-close-batch).
5. {needs="promotion.board edit"} Open [Report For Board](#promotion/board) and enter the board's date. See [Enter the board date](#advancement-set-date).
6. Open [Update New Promotions](#promotion/promoted) to read the result.

## List Of Officers Due {#advancement-due screen=promotion.due}

The page lists officers who are due for the next rank. **Months in Rank** is the time at the current rank. The page only reads. The number of months is kept in [Settings](#admin/settings).

![Officers due for promotion](shot:advancement-due-list)

### Make a promotion batch {#advancement-make-batch needs="promotion.due add"}

1. Open [List Of Officers Due](#promotion/due).
2. Choose a **Branch**, **Specialisation** and **Current Rank** to narrow the list. Each has **All**.
3. Read the line above the list, for example **51 officers are due, 8 already in an open batch**.
4. Press **Create Promotion Batch**.
5. Read the dialog: the batch number, the filters and **Officers to Add**.
6. Press **Create Batch**.

A batch number looks like `DOA-ME-ALL-ALL-000001`. An officer already in a batch is left out.

![Create Promotion Batch](shot:advancement-create-batch)

## Update of List {#advancement-review screen=promotion.review}

Pick a batch to see its officers with the months in rank and the new rank.

![Reviewing a batch](shot:advancement-review-page)

### Review a batch {#advancement-review-batch needs="promotion.review view"}

1. Open [Update of List](#promotion/review).
2. Choose the batch in **Batch Number**.
3. Press an officer.
4. {needs="promotion.review edit"} Press **Set New Rank**. Choose the **New Rank**. An officer is promoted one rank at a time. Type **Remarks** if you need to. Press **Set New Rank**.
5. {needs="promotion.review edit"} Press **Not Recommended** to hold an officer back. Type the **Reason**, then press **Not Recommended** again. The row is struck out and the Promotion Form shows it. The officer is on the due list again next time.
6. {needs="promotion.review delete"} Press **Remove** to take the officer out of the batch.
7. {needs="promotion.review add"} Press **Add Personnel** to add an officer. Find it in **Officer** and press **Add to Batch**.
8. Press **Print Form** to open the Promotion Form, or **Export Excel**.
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

## Close {#advancement-close screen=promotion.close}

The page shows each batch and whether it is **Ready**: every officer has a new rank and every department has approved.

![Batches ready to close](shot:advancement-close-list)

### Close a batch {#advancement-close-batch needs="promotion.close edit"}

1. Open [Close](#promotion/close).
2. Press a batch that says **Ready**.
3. Press **Close Batch**.
4. Type the **Authority**, the signal that authorises it. Each authority is used once.
5. Type the **Close Date**. It cannot be in the future or before the batch began.
6. Press **Close Batch** again.

If the page says **This batch cannot be closed yet**, the dialog lists what is missing.

> **Important:** A closed batch is final and is never reopened. A correction is made on the officer's record.

## Report For Board {#advancement-board screen=promotion.board}

The board's approval date makes the new rank take effect. The officer's rank and its Promotion tab change on that date. A date today or earlier applies now. A later date is scheduled, and the system applies it on that day.

![Entering board dates](shot:advancement-board-list)

### Enter the board date {#advancement-set-date needs="promotion.board edit"}

1. Open [Report For Board](#promotion/board).
2. Choose a closed batch in **Batch Number**.
3. Press an officer, then press **Set Date**. Choose the **Board Approval Date** and save.
4. To date the whole batch, press **Set Date for Batch**, choose the **Board Approval Date** and press **Save Date**. Dates already entered stay as they are.

If the page says **Only a closed batch with its authority gets board dates**, close the batch first.

## Update New Promotions {#advancement-promoted screen=promotion.promoted}

This page lists every promotion batch, its authority and how many officers were promoted. A date not yet reached reads **Pending**.

### Read the promoted ranks {#advancement-read-promoted needs="promotion.promoted view"}

1. Open [Update New Promotions](#promotion/promoted).
2. Narrow the list with **Branch**, **Rank**, **Signal Code** and **Batch No**.
3. Press a batch to see its officers.
4. Press **Print Promotion Report** for that batch, or **Print Batch Summary** and **Export Excel** on the list.

## Excel Upload {#advancement-upload screen=promotion.upload}

This page loads past promotions for many officers from one workbook.

### Upload promoted ranks {#advancement-upload-rates needs="promotion.upload add"}

1. Open [Excel Upload](#promotion/upload).
2. Press **Download Template**. The columns are Service No, Old Rank, New Rank, Effective Date, Authority, Decoration and Remark.
3. Fill in one row for each promotion.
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
  2: button "Print Form" | Open the Promotion Form
```

```shot advancement-close-list
open: #promotion/close
as: admin
crop: #app-main
height: 400
```

```shot advancement-board-list
open: #promotion/board
as: admin
crop: #app-main
height: 520
marks:
  1: button "Set Date for Batch" | Date the whole batch
```
