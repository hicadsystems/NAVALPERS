---
title: Personal Records
summary: Find an officer, read and update its record, add officers one by one or in a batch, keep its documents, and read your own details.
order: 20
module: officers
---

Personal Records holds the service record of every officer. Its menu has **Update My Details**, **Batch Upload**, **RTD Officers**, **Current Officers List**, **View Document** and **View Confidential Doc**. This chapter covers each of them, adding an officer, and the record and its tabs.

You see only the pages and buttons your role may use. A Records Clerk, for example, can look up and update records but cannot add new officers.

## Current Officers List {#officers-current screen=officers.list}

**Current Officers List** lists the officers who serve now. It is the first page of **Personal Records**. On a desktop it is a table. On a phone each officer is a card.

![The Current Officers list](shot:officers-current-list)

### Find an officer {#officers-find needs="officers.list view"}

1. Open [Current Officers List](#officers/current).
2. Type a Service Number or part of a name in **Search**. The list narrows as you type.
3. Choose a rank in **All Ranks** to see one rank only.
4. Choose a ship or unit in **All Ships** to see that one only.
5. Choose a branch in **All Branches** to see one branch only. A branch tile on the Dashboard opens this list with its branch chosen.
6. Press the page buttons under the list to move through the pages. Each page has 25 officers.

The number under the search box says how many officers match, for example **391 found**.

> **Tip:** Clear the search box and the filters to see everyone again.

### Open an officer {#officers-open-officer needs="officers.list view"}

1. Press a row in the list.
2. On a wide screen the officer opens beside the list, and the first officer is already open when the page loads. On a phone, or a narrow screen, it opens in a dialog or a sheet from the bottom.
3. Read the quick facts: Service Number, name, rank, branch, **Current Ship**, **On Ship For**, **Command**, **Commission Type**, **Phone**, **Age**, **State of Origin**, **Nationality** and the number of **Documents**.
4. Press **Open Record** to see the whole record.
5. {needs="officers.edit view"} Press **Print Profile** to print the **Nigerian Navy Officers Profile**. It opens in a preview with **Download** and **Print**.
6. Press **Documents** to open the officer's documents.

### Export the list {#officers-export needs="officers.list view"}

1. Open [Current Officers List](#officers/current) and set the search and filters you need.
2. Press **Export** at the top right.
3. Choose **Copy Rows**, **Excel**, **PDF** or **CSV**.
4. The file holds the rows that match your filters, not only the page you are on.

## RTD Officers {#officers-former screen=officers.list}

**RTD Officers** lists officers who have left the service by retirement, discharge or death. The page's title is **Former Officers List**. It works like Current Officers List. Search, filters, a row that opens the officer, and **Export** all behave the same way. The list shows each officer's **Exit Date**, **Exit Type** and **Exit Reason**.

### Read a former officer {#officers-read-former needs="officers.list view"}

1. Open [RTD Officers](#officers/former).
2. Search by Service Number or name.
3. Press a row, then press **Open Record**.
4. Read the record. **Status** shows **Former**, and **Exit Type**, **Exit Date** and **Exit Reason** say how the officer left.

![The RTD Officers list](shot:officers-former-list)

> **Important:** A former officer cannot be appointed, promoted, appraised or charged. Disciplinary Action refuses a former officer with a message.

## Adding an Officer {#officers-new-officer screen=officers.new}

An officer is added in a dialog with four steps: **Basic Details**, **Contact**, **Health** and **Official**. On a phone the dialog is a sheet from the bottom.

![The New Officer dialog](shot:officers-new-officer-dialog)

### Add an officer {#officers-add-officer needs="officers.new add"}

1. Open [Current Officers List](#officers/current).
2. Press **New Officer** at the top right. On a phone press the plus button at the bottom right. The dialog opens at **Basic Details**.
3. Choose the **Rank** and type the **Service Number**, **Surname**, **First Name** and **Date of Birth**. These five are required.
4. Fill in the other fields you know, such as **Gender**. **Nationality** starts as Nigerian; change it if the officer is not.
5. Press **Choose Photo** to add a passport photograph. It can be a JPG, PNG or WebP file up to 5 MB.
6. Press **Next** to go to **Contact**, then **Health**, then **Official**. What you typed is kept when you move between steps.
7. At **Official**, choose the branch, command, specialisation, entry mode, ship and the dates, and the **Commission Type**, **Commission Date** and **Awards** if you know them.
8. Press **Save Officer**.
9. The record opens.

If a required field is empty or a date is wrong, the dialog goes back to the step that holds it and the message is under the field.

Everything except the Rank, Service Number, Surname, First Name and Date of Birth can be added later from the record.

| Field | What to enter | Needed |
|---|---|---|
| **Service Number** | The officer's number, for example `NN/0005`. It is also the officer's user name | Yes |
| **Surname** | Family name. The system writes it in capitals | Yes |
| **First Name** | Given name | Yes |
| **Date of Birth** | dd/mm/yyyy, not in the future | Yes |
| **Rank** | From the list | Yes |
| **Nationality** | Up to 30 characters. Nigerian unless you change it | No |
| **Office Address** | Up to 100 characters, on the **Contact** step | No |
| **Commission Type** | From the list, on the **Official** step | No |
| **Commission Date** | dd/mm/yyyy, not in the future and not before the date of birth | No |
| **Awards** | Up to 100 characters | No |

If the page says the **Service Number already exists in NAVPERS**, an officer with that number is on file. Check the number. Search for the officer in [Current Officers List](#officers/current) and open it instead.

## The Officer's Record {#officers-record screen=officers.edit}

The record shows everything held about one officer. At the top are the photograph, the name, the labels, the buttons **Edit Details**, **Print Dossier** and **Delete**, and a completeness bar, for example **Record 70% complete**. The bar is red below 50%, amber to 79% and green from 80%.

Below the bar are ten tabs, and **Discipline** for roles that may read cases.

| Tab | What it holds |
|---|---|
| **Details** | Basic Details, Contact, Health and Official, as four cards |
| **Next of Kin** | The people to call, with their address and contact details, and a photograph |
| **Spouse** | The officer's spouse, with the address |
| **Children** | The officer's children, with the address, sex, date of birth and school |
| **Promotion** | Every rank the officer has held: **To Rank**, **From Rank**, **Effective Date** and **Signal Code**, newest first. Under them, **Appraisals** lists the officer's appraisals by period |
| **Appointment** | The postings, as a timeline with the current one at the top, each with its number, what the officer was appointed as, its command, branch and status |
| **Training** | Courses attended, with the country, qualification and any decoration or award |
| **Education** | Qualifications, with the institution and country |
| **Language** | Languages, and whether the officer can read, write and speak each |
| **Documents** | Scanned papers by category, with **Upload Document** |

![An officer's record](shot:officers-record)

### Read a record {#officers-read-record needs="officers.edit view"}

1. Open an officer from [Current Officers List](#officers/current) with **Open Record**.
2. Read the top of the page: rank, ship, branch and command.
3. Press a tab to read that part of the record. A small number on a tab is how many entries it holds.
4. Press **Print Dossier** at the top to print the whole record as a PDF. It opens in a preview with **Download** and **Print**.
5. Press **Print** on a tab to print that tab only.

The **Details** tab shows the **Nationality** with Basic Details, the **Office Address** with Contact, and the **Commission Type**, **Commission Date** and **Awards** with Official. An empty field shows **N/A**.

> **Tip:** A **Discipline** tab shows pending and concluded cases. It is for reading only, and only if your role may see Concluded Cases.

### Change an officer's details {#officers-edit-details needs="officers.edit edit"}

1. Open the record and stay on **Details**.
2. Press **Edit** on the card you want to change, for example **Basic Details**, or **Edit Details** at the top.
3. Change the fields.
4. Press **Save**.

> **Important:** When you change the **Service Number**, the officer's user name changes with it.

### Add an entry to a tab {#officers-add-entry needs="officers.edit add"}

1. Open the record and press a tab, for example **Next of Kin**.
2. Press the tab's add button, for example **Add Next of Kin**, **Add Promotion**, **Add Posting**, **Add Course**, **Add Qualification** or **Add Language**.
3. Fill in the dialog. Fields with a star are required.
4. Press **Save**.

![Adding a next of kin](shot:officers-add-next-of-kin)

A new line on **Promotion** changes the officer's rank and **Seniority Date** when it is the latest one.

![Adding a promotion](shot:officers-add-promotion)

### Read an entry in full {#officers-view-details needs="officers.edit view"}

The lists on **Next of Kin**, **Spouse**, **Children**, **Promotion**, **Appointment**, **Training** and **Education** show only the main facts of each entry. To read all of it:

1. Open the record and press the tab.
2. Press the entry's row or card.
3. Read the details, one fact on each line.
4. Press **Close**. If your role may change entries, **Edit** and **Delete** are in the same place.

![An entry in full](shot:officers-view-details)

### What each tab asks for {#officers-tab-fields needs="officers.edit view"}

Fields with a star are required. Dates are dd/mm/yyyy. Names are kept as you type them.

| Tab | Fields |
|---|---|
| **Next of Kin** | **First Name** \*, **Last Name** \*, **Next of Kin Type** (**Main** or **Alternate**; at most two, the first is Main), **Relationship** \*, **Date of Birth**, **Mobile Number** \*, **Home Number**, **Email Address** \*, **Place of Work**, **Full Address** \* |
| **Spouse** | **Full Name** \*, **Date of Birth**, **Date of Marriage**, **Phone Number**, **Email Address**, **Street**, **Town**, **State**, **Local Government**, **P.O. Box** |
| **Children** | **Full Name** \*, **Sex**, **Date of Birth**, **Phone Number**, **Email Address**, **Street**, **Town**, **State**, **Local Government**, **P.O. Box**, **School**, **Occupation**, **Office Address** |
| **Promotion** | **To Rank** \*, **Effective Date** \*, **Signal Code**, **Decoration/Award** (up to 50 characters), **Remark** (up to 100 characters). **From Rank** is the rank before it |
| **Appointment** | **Ship or Unit** \*, **Appointed As**, **Command**, **Branch**, **Staff Branch**, **State**, **Rank at Posting**, **Authority**, **From** \*, **To**, **Decoration/Award**, **Status**, **Remarks** |
| **Training** | **Course** \*, **Institution**, **Country**, **Qualification**, **Result or Class**, **Decoration/Award**, **From** \*, **To** |
| **Education** | **Qualification** \*, **Institution**, **Country**, **Class or Grade**, **From**, **To** |
| **Language** | **Language** \*, **Can Read**, **Can Write**, **Can Speak** |

- **Relationship** is picked from [Static Tables](#tables/relationship).
- **Local Government** lists only the local governments of the **State** you chose. Choose the **State** first.
- A **Date of Birth** cannot be in the future. The lists show the child's or next of kin's age. A **Date of Marriage** cannot be in the future or before the spouse's date of birth.
- **To** cannot be before **From**.
- A posting's **No.** is its place in the officer's history by its **From** date. It is worked out each time it is shown, so it changes when an earlier posting is added.
- **Appointed As** is picked from [Static Tables](#tables/appointment), **Course** from [Training](#tables/training) and **Qualification** from [Qualification](#tables/qualification). **Country** starts as Nigeria.
- The same course with the same start date cannot be added twice for one officer. **Decoration/Award** on a course takes up to 50 characters.
- An education entry brought in from the old system may show **Qualification (as recorded)**, the old text. It cannot be typed over. Pick a **Qualification** to replace it on the screens and the printouts.
- On **Appointment**, picking the **Ship or Unit** fills its **Command**. You may change it. **Branch** starts as the officer's branch and **Status** starts as **Active**.
- **Authority** is the signal that posted the officer, for example `NHQ/NP/APPT/192/2025`.
- On **Promotion**, the rank on **Basic Details** and the **Seniority Date** follow the latest line. The first rank cannot be added there: it is set when the officer is added.
- When an appointment takes effect, the new posting is made for you with the ship's command, the officer's branch, the batch's authority and the status **Active**.

![Adding a posting](shot:officers-add-posting)

To change an entry, press its edit icon.

{needs="officers.edit delete"} To remove an entry, press its delete icon and confirm.

### Delete an officer {#officers-delete-officer needs="officers.edit delete"}

1. Open the record.
2. Press **Delete** at the top.
3. Read the question. It says the record, its ten tabs and its documents are removed.
4. Press **Delete Officer** to confirm, or **Cancel** to stop.

> **Important:** Deleting cannot be undone. The Audit Trail keeps a note of who deleted it. An officer who has left the service should stay on file as a former officer, not be deleted.

## Batch Upload {#officers-batch-upload screen=officers.upload}

Batch Upload adds many officers from one Excel workbook. It has three steps: **Download Template**, **Upload Workbook** and **Review and Commit**.

![The Batch Upload page](shot:officers-batch-upload)

### Add officers from a workbook {#officers-upload-workbook needs="officers.upload add"}

1. Open [Batch Upload](#officers/upload).
2. Press **Download Template**. A workbook opens with every column and its allowed values. Press **View Columns** to read the columns and what each takes on the page; the columns added lately are marked **New**.
3. Fill in one row for each officer. Keep the first row as it is.
4. Press **Choose an .xlsx workbook** and pick your file.
5. Press **Check and Commit**.
6. Read the three counts: **Added**, **Skipped** and **Errors**.
7. Read **Rows Not Added**. Each row says why it was left out.
8. Press a Service Number under **Officers Added** to open that record.

Each row needs a **Service Number**, **Rank**, **Surname**, **First Name** and **Date of Birth**. Dates are YYYY-MM-DD. The **Commission Date** cannot be in the future or before the date of birth, and an empty **Nationality** is Nigerian.

Service Numbers already on file are skipped. Rows with a mistake are left out and named. All the other rows are added together.

If the page says **Choose an .xlsx workbook.**, the file is not an Excel file. Save it as `.xlsx` and try again.

> **Tip:** Fix the rows under **Rows Not Added** in the same workbook, remove the rows already added, and upload it again.

## Documents {#officers-documents screen=officers.documents}

Documents (**View Document** in the menu) holds the scanned papers of each officer, sorted by category: Appointment, Certificate, Request Forms, Emolument / Re-engage Forms, General Forms and Other. Each document can carry a short **Description**, shown under its file name.

If your role has **View Confidential Doc**, you also see the **Confidential** category and the officer's confidential documents, each marked with a lock. Without it you do not see them at all, nor count them. See [View Confidential Doc](#officers-confidential).

![The Documents page](shot:officers-documents-page)

### Find an officer's documents {#officers-find-documents needs="officers.documents view"}

1. Open [Documents](#officers/documents).
2. Press **Choose an Officer** and type at least two characters of the Service Number or name.
3. Press the officer in the list.
4. Press a category chip, for example **Certificate**, to show that category.
5. Press a file to open it. Its name, category and description show beside the list.
6. Press **Preview PDF** to read a PDF in the preview, or **Download** to save the file.

### Upload a document {#officers-upload-document needs="officers.documents add"}

1. Find the officer as in [Find an officer's documents](#officers-find-documents).
2. Press **Upload Document**.
3. Choose the **Category**.
4. Type a **Description** if you wish: what the document is, in up to 200 characters.
5. Choose the **File**. It can be a PDF, an image or a Word document.
6. Press **Upload**.

If the page says **Choose a category.** or **Choose a file.**, fill in the field it names.

### Delete a document {#officers-delete-document needs="officers.documents delete"}

1. Open the document.
2. Press **Delete**.
3. Press **Delete Document** to confirm.

## View Confidential Doc {#officers-confidential screen=officers.confidential}

View Confidential Doc shows an officer's confidential documents only: papers in the **Confidential** category, such as a board of inquiry statement or a medical board report. Only roles with **View Confidential Doc** see this page, the Confidential category and those documents, wherever documents are shown. Each time someone opens, downloads, uploads or deletes a confidential document, the **Audit Trail** records it with the file name.

### Read an officer's confidential documents {#officers-read-confidential needs="officers.confidential view"}

1. Open [View Confidential Doc](#officers/confidential).
2. Type at least two characters of the officer's Service Number or name and press the officer in the list.
3. Read how many confidential documents the officer has, beside the officer.
4. Press a document to open it. Its name and description show beside the list, marked **Confidential**.
5. Press **Preview PDF** to read a PDF in the preview, or **Download** to save the file.

![An officer's confidential documents](shot:officers-confidential-page)

### Upload a confidential document {#officers-upload-confidential needs="officers.confidential add"}

1. Find the officer as in [Read an officer's confidential documents](#officers-read-confidential).
2. Press **Upload Confidential Document**. The **Category** is already **Confidential**.
3. Type a **Description** if you wish, in up to 200 characters.
4. Choose the **File** and press **Upload**.

You can also upload a confidential document from [Documents](#officers-documents) or the record's **Documents** tab: choose the **Confidential** category.

### Delete a confidential document {#officers-delete-confidential needs="officers.confidential delete"}

1. Open the document.
2. Press **Delete**.
3. Press **Delete Document** to confirm.

## My Details {#officers-my-details screen=officers.my-details}

My Details (**Update My Details** in the menu) is your own record, for reading. Every person with an account has one. You cannot change it here. Ask the Records office to correct a mistake.

![My Details](shot:officers-my-details-page)

### Read your own record {#officers-read-my-details needs="officers.my-details view"}

1. Open [My Details](#officers/my-details). On a phone press **My Details** in the bottom bar.
2. Read the cards under **Details**.
3. Press a tab to read the rest of your record.
4. Press **Print Dossier** to print it.

```shot officers-current-list
open: #officers/current
as: admin
crop: #app-main
height: 520
marks:
  1: searchbox | Type a Service Number or a name
  2: button "Export" | Save the list
```

```shot officers-new-officer-dialog
open: #officers/new
as: admin
do:
  - wait: label "Surname *"
crop: modal
marks:
  1: button "Next" | Go to the next step
```

```shot officers-view-details
open: #officers/edit/NN%2F1500
as: admin
do:
  - click: tab "Next of Kin 2"
  - click: text "Etim Bassey"
  - wait: text "Full Address"
crop: modal
marks:
  1: text "Full Address" | The address of the next of kin
  2: button "Edit" | Change the entry
```
```shot officers-add-posting
open: #officers/edit/NN%2F1500
as: admin
do:
  - click: tab "Appointment 3"
  - click: button "Add Posting"
  - wait: label "Authority"
  - click: heading "Add Posting"
crop: modal
marks:
  1: label "Authority" | The signal
  2: button "Save" | Save the posting
```
```shot officers-record
open: #officers/edit/NN%2F1500
as: admin
crop: #app-main
height: 480
marks:
  1: button "Edit Details" | Change the details
  2: button "Print Dossier" | Print the record
  3: tab "Next of Kin 2" | A tab of the record
```

```shot officers-add-next-of-kin
open: #officers/edit/NN%2F1500
as: admin
do:
  - click: tab "Next of Kin 2"
  - click: button "Add Next of Kin"
  - wait: label "First Name *"
crop: modal
marks:
  1: label "First Name *" | Required
  2: button "Save" | Save the entry
```

```shot officers-batch-upload
open: #officers/upload
as: admin
crop: #app-main
marks:
  1: button "Download Template" | Step 1
  2: button "Choose an .xlsx workbook" | Step 2
```

```shot officers-documents-page
open: #officers/documents
as: admin
crop: #app-main
height: 360
marks:
  1: css #app-main input | Find the officer first
```

```shot officers-my-details-page
open: #officers/my-details
as: officer
crop: #app-main
height: 500
marks:
  1: button "Print Dossier" | Print your record
  2: tab "Details" | Press a tab to read more
```

```shot officers-former-list
open: #officers/former
as: admin
crop: #app-main
height: 520
marks:
  1: searchbox | Type a Service Number or a name
```

```shot officers-add-promotion
open: #officers/edit/NN%2F1500
as: admin
do:
  - click: tab "Promotion 4"
  - click: button "Add Promotion"
  - wait: label "Effective Date *"
  - click: heading "Add Promotion"
crop: modal
marks:
  1: label "Effective Date *" | The day the rank took effect
  2: button "Save" | Save the line
```

```shot officers-confidential-page
open: #officers/confidential/NN%2F1601
as: admin
crop: #app-main
height: 560
marks:
  1: button "Upload Confidential Document" | Add a confidential document
```
