---
title: Career & Advancement
summary: Record each officer's character and efficiency grades for a period, read the report and manage the periods.
order: 70
module: assessment
---

Career & Advancement records an appraisal of each officer for an appraisal period. Each appraisal has a **Character** grade from **A** to **F** and an **Efficiency** grade from **A** to **D**. The two scales are kept in [Appraisal Ratings](#tables/appraisal-ratings) in Static Tables. An officer has one appraisal in each period, and it keeps the officer's rank, Appointed As and ship at the time.

## Appraisal Input {#assessment-grading screen=career.grading}

This page lists the current officers for the open period and shows who is appraised. The line above the list counts them, for example **12 of 40 current officers appraised**.

![Appraisal Input](shot:assessment-grading-list)

### Find who is still to appraise {#assessment-find needs="career.grading view"}

1. Open [Appraisal Input](#career/grading).
2. Type a **Service No or Name**, or choose **To Appraise** or **Appraised** in **Status**.
3. Press an appraised row to read its appraisal.

### Record an appraisal {#assessment-initiate needs="career.grading add"}

1. Open [Appraisal Input](#career/grading).
2. Press **Record Appraisal**, or press an officer marked **To appraise**.
3. Find the **Officer**. The dialog shows the officer's rank, Appointed As and ship at the end of the period.
4. Choose the **Period**. Only open periods are listed.
5. Choose the **Character** grade (A to F) and the **Efficiency** grade (A to D).
6. Type a **Remark** if you need one.
7. Type the **CO's Name**.
8. Press **Record Appraisal**.

If the page says the officer already has an appraisal in that period, it names the first one. Open that appraisal instead.

![The Record Appraisal dialog](shot:assessment-initiate-dialog)

## Appraisal Review {#assessment-review screen=career.review}

This page lists every appraisal recorded. Each row shows the officer, the period and the two grades.

### Find an appraisal {#assessment-find-review needs="career.review view"}

1. Open [Appraisal Review](#career/review).
2. Type a **Service No or Name**, or choose a **Period**, **Ship**, **Rank at the Time**, **Character** or **Efficiency**.
3. Press a row to read the appraisal: the grades, the rank, Appointed As and ship at the time, the CO's name and the remark.

### Edit an appraisal {#assessment-edit needs="career.review edit"}

1. Open [Appraisal Review](#career/review) and press the appraisal.
2. Press **Edit**.
3. Change a field and press **Save Changes**.

If the page says **Nothing was changed**, you saved without a change. Edit a field first. The Audit Trail keeps the before and after.

> **Important:** An appraisal can be changed only while its period is open. A closed period is read-only.

### Cancel an appraisal {#assessment-cancel needs="career.review delete"}

1. Open [Appraisal Review](#career/review) and press the appraisal.
2. Press **Cancel Appraisal**.
3. Type the **Reason**. It is required.
4. Press **Cancel Appraisal** again. Press **Keep Appraisal** to stop.

The appraisal leaves the lists and the officer may be appraised again for that period.

## Appraisal Report {#assessment-report screen=career.report}

The report shows the appraisals of a period with three figures and the **Grade Counts**, one table for each scale.

![The Appraisal Report](shot:assessment-report-page)

### Read and print the report {#assessment-read-report needs="career.report view"}

1. Open [Appraisal Report](#career/report).
2. Choose a **Period**, **Ship**, **Rank**, **Branch**, **Character** or **Efficiency**.
3. Read **Appraisals**, **Character A or B** and **Efficiency A or B**.
4. Read **Grade Counts**: how many officers got each Character grade and each Efficiency grade.
5. Press **Print PDF** or **Export Excel**. Both use the filters you set.

## Appraisal Period Setup {#assessment-periods screen=career.periods}

A period is a stretch of dates in which appraisals are recorded, for example **2026 Second Half**.

![The appraisal periods](shot:assessment-periods-list)

### Add a period {#assessment-add-period needs="career.periods add"}

1. Open [Appraisal Period Setup](#career/periods).
2. Press **Add Period**.
3. Type a **Name**. Each name is used once.
4. Choose the **Start Date** and the **End Date**. The end must be after the start. Periods never overlap.
5. Press **Add Period**.

A new period is open at once.

### Edit or close a period {#assessment-close-period needs="career.periods edit"}

1. Press the period.
2. Press **Edit** to change its name or dates, then press **Save Period**.
3. Press **View Appraisals** to open the period's appraisals on Appraisal Review.
4. Press **Close Period** to end it. The dialog warns how many current officers have no appraisal.
5. Press **Close Period** again to confirm.

> **Important:** Closing a period is final. A closed period is read-only everywhere.

```shot assessment-grading-list
open: #career/grading
as: admin
crop: #app-main
height: 520
marks:
  1: button "Record Appraisal" | Record an appraisal
```

```shot assessment-initiate-dialog
open: #career/grading
as: admin
do:
  - click: button "Record Appraisal"
  - wait: button "Record Appraisal"
crop: modal
marks:
  1: button "Record Appraisal" | Save the appraisal
```

```shot assessment-report-page
open: #career/report
as: admin
crop: #app-main
height: 490
marks:
  1: button "Print PDF" | Print the report
  2: button "Export Excel" | Save as a workbook
```

```shot assessment-periods-list
open: #career/periods
as: admin
crop: #app-main
height: 440
marks:
  1: button "Add Period" | Add a period
```
