---
title: Reports
summary: Read the seven reports on personnel, disposition, ten appointments, ships, nominal roll, manning and retirements, and print or export each one.
order: 110
module: reports
---

Reports are read-only pages. They change no record. The tabs come in this order: **All Personnel**, **Disposition Report**, **Ten Appointments Report**, **Ship History**, **Nominal Roll**, **Manning State** and **Retirement Forecast**. Each one has filters on the screen, a **Print PDF** button for a printed report and an **Export Excel** button for a workbook. The PDF and the workbook use the same filters as the screen.

## Printing and Exporting {#reports-printing needs="reports.ship-history view"}

### Print or export any report {#reports-print-export needs="reports.all-personnel view"}

1. Open the report.
2. Set the filters.
3. Press **Print PDF**. The report opens in the preview. Press **Download PDF** or **Print**.
4. Or press **Export Excel** to save a workbook.

## All Personnel {#reports-all-personnel screen=reports.all-personnel}

The Officers Report lists officers with the filters you choose. It shows the Service Number, the name and rank, the branch and specialisation, the ship or establishment, and the status: **Current**, or **RTD** for an officer who has left the service.

![The All Personnel report](shot:reports-all-personnel-page)

### Read the Officers Report {#reports-read-all-personnel needs="reports.all-personnel view"}

1. Open [All Personnel](#reports/all-personnel).
2. Choose any of **Status** (Current, RTD or All), **Rank From** and **Rank To**, **Branch**, **Command**, **Ship/Establishment**, **Specialisation**, **Course From** and **Course To**, **Staff Branch**, **State**, **Local Government**, **Geo-Political Zone** and **Sort By**.
3. Read the figures: **Personnel**, **Current** and **RTD**.
4. Press a row to see every detail in a dialog.

- **Exit Type** appears when you choose **RTD**. It narrows the list to one way of leaving, for example **RETIRED**.
- **Rank From** and **Rank To** give a range of ranks, from the lower to the higher. Leave one empty to go to the lowest or the highest rank. Choose the same rank in both for one rank only. If Rank From is above Rank To, the page says so and lists nothing until you swap them.
- **Course From** and **Course To** work the same way, in the order of the Course table.
- **Local Government** lists the local governments of the **State** you chose. Choose a State first.
- **Sort By** puts the officers in order by name, rank (senior first), seniority, date of birth, branch, command, ship or establishment, course or state.

## Disposition Report {#reports-disposition screen=reports.disposition}

The report shows where the current officers serve, as at today: each ship or establishment with its count and its share, and the count of each rank under **By Rank**. For one specialisation, it can also list the officers by name.

![The Disposition Report](shot:reports-disposition-page)

### Read the disposition {#reports-read-disposition needs="reports.disposition view"}

1. Open [Disposition Report](#reports/disposition).
2. Choose a **Command**, **Area Office** or **Specialisation** to narrow it.
3. Read **Ships and Units**, **Current Officers** and **Largest**.
4. Press a row to see the count of every rank on that ship or establishment.

### List one specialisation's officers {#reports-disposition-list needs="reports.disposition view"}

1. Open [Disposition Report](#reports/disposition).
2. Choose the **Specialisation**. **Counts by Ship** and **List Officers** appear above the figures.
3. Press **List Officers**. The page lists that specialisation's current officers by name, with the ship or establishment and the date joined.
4. Press **Print PDF** for the Disposition Report of that specialisation, or **Export Excel** for its workbook.
5. Press **Counts by Ship** to go back to the counts.

## Ten Appointments Report {#reports-ten-appointments screen=reports.ten-appointments}

The report lists the current officers by branch, the highest rank first, then by seniority. For each officer it shows the latest ten appointments, newest first. Each appointment reads: Appointed As, the ship or establishment, and the date it started. When an officer has more than ten on file, the older ones are left out. An officer with fewer than ten shows them all.

![The Ten Appointments Report](shot:reports-ten-appointments-page)

### Read the latest ten appointments {#reports-read-ten-appointments needs="reports.ten-appointments view"}

1. Open [Ten Appointments Report](#reports/ten-appointments).
2. Choose a **Branch**, a **Command** or a **Rank** to narrow it. With no Branch, every branch is listed.
3. Read **Current Officers**, **Branches** and **Ten or More on File**.
4. Read **Latest Appointment** and how many appointments each officer has on file.
5. Press a row to see the officer's details and the latest ten appointments, numbered from the newest.
6. Press **Print PDF** for the printed report, grouped by branch, or **Export Excel** for a workbook with one row for each officer and a column for each of the ten appointments.

## Ship History Report {#reports-ship-history screen=reports.ship-history}

The report shows the officers posted to one ship or unit over a period, with the dates, and **Aboard** for those still there. It also shows the number of postings, how many are aboard now and the average tour.

![The Ship History Report](shot:reports-ship-history-page)

### Read a ship's history {#reports-read-ship-history needs="reports.ship-history view"}

1. Open [Ship History](#reports/ship-history).
2. Choose the **Ship or Unit**. The page asks you to pick one first.
3. Choose **From** and **To** if you want a period.
4. Read the list: Service Number, name, rank, from, to.

## Nominal Roll {#reports-nominal-roll screen=reports.nominal-roll}

The Nominal Roll lists the officers serving on one ship or unit, or on every ship of a command. The highest rank comes first, then the seniority date. It shows when each officer joined the ship and the months there.

![The Nominal Roll](shot:reports-nominal-roll-page)

### Read a nominal roll {#reports-read-nominal-roll needs="reports.nominal-roll view"}

1. Open [Nominal Roll](#reports/nominal-roll).
2. Choose a **Ship or Unit**, or a **Command**. The page asks for one of them first.
3. Narrow it with **Branch** and **Rank** if you want.
4. Read the total and the count of each rank.

For a command, the printed roll is grouped by ship.

## Manning State {#reports-manning-state screen=reports.manning-state}

Manning State sets each ship's manning requirement against the officers borne. The difference is a pill: short is red, over is amber and exact is green.

![The Manning State report](shot:reports-manning-state-page)

### Read the manning state {#reports-read-manning-state needs="reports.manning-state view"}

1. Open [Manning State](#reports/manning-state).
2. Choose a **Command**, **Ship or Unit**, **Rank** or **Specialisation**. Choose **Show** to see only the ships that are short.
3. Read the figures **Ships**, **Required**, **Borne** and **Short**, then each ship's **Required**, **Borne** and **Difference**.
4. Press a row to see the ship's lines by rank and specialisation.

## Retirement Forecast {#reports-retirement-forecast screen=reports.retirement-forecast}

The forecast lists the current officers who become due for retirement in the next 6, 12 or 24 months, soonest first. It says why: age, or years of service, as set for the officer's rank in [Settings](#admin/settings). Years count from the Date of Commission.

![The Retirement Forecast](shot:reports-retirement-forecast-page)

### Read the forecast {#reports-read-forecast needs="reports.retirement-forecast view"}

1. Open [Retirement Forecast](#reports/retirement-forecast).
2. Choose the **Period**: 6, 12 (the default) or 24 months.
3. Narrow it with **Branch**, **Rank** or **Ship or Unit**.
4. Read the count of each quarter.
5. Read **Already Due Today**. Press **Open List Of Officers Due** to deal with those officers.

```shot reports-ship-history-page
open: #reports/ship-history
as: admin
crop: #app-main
height: 380
```

```shot reports-all-personnel-page
open: #reports/all-personnel
as: admin
crop: #app-main
height: 560
marks:
  1: button "Print PDF" | Print the report
```

```shot reports-nominal-roll-page
open: #reports/nominal-roll
as: admin
crop: #app-main
height: 380
```

```shot reports-manning-state-page
open: #reports/manning-state
as: admin
crop: #app-main
height: 560
```

```shot reports-retirement-forecast-page
open: #reports/retirement-forecast
as: admin
crop: #app-main
height: 560
marks:
  1: button "Print PDF" | Print the report
```

```shot reports-disposition-page
open: #reports/disposition
as: admin
do:
  - phone click: button "Filters"
crop: #app-main
height: 560
marks:
  1: label "Specialisation" | Choose one to list its officers by name
  2: button "Print PDF" | Print the report
```

```shot reports-ten-appointments-page
open: #reports/ten-appointments
as: admin
do:
  - phone click: button "Filters"
crop: #app-main
height: 560
marks:
  1: label "Branch" | Narrow it to one branch
  2: button "Export Excel" | One row for each officer, ten appointment columns
```
