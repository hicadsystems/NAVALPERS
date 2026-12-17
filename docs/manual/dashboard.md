---
title: Dashboard
summary: Read the five tiles, the officers of each branch, the recent commissions and the count of officers by rank.
order: 10
module: dashboard
---

The Dashboard is the first page after you sign in. It gives you the main numbers at a glance. Every figure is counted live from the records, so it is always up to date.

## The Dashboard {#dashboard-home-page screen=dashboard.home}

The page has four parts: the five tiles at the top, **Current Officers by Branch**, **Recently Commissioned** and **Current Officers by Rank**.

![The Dashboard](shot:dashboard-overview)

### Read the Dashboard {#dashboard-read}

1. Open **Dashboard** from the sidebar, or press **Home** at the bottom of a phone.
2. Read the five tiles at the top: **Officers**, **Appointment**, **Disciplinary**, **Retirement** and **Appraisals**.
3. Press the small line at the foot of a tile to open the page that line counts. For example, the line under **Disciplinary** opens [Pending Cases](#disciplinary/pending).
4. Read **Current Officers by Branch**: one tile for each branch in use, with its number of current officers.
5. {needs="officers.list view"} Press a branch's tile to open the [Current Officers List](#officers/current) for that branch. **View All** beside the heading opens the whole list.
6. Read **Recently Commissioned** for the officers commissioned most recently. Press **View All** to open the [Current Officers List](#officers/current) list.
7. Read **Current Officers by Rank** for the number of serving officers at each rank, from Midshipman (MID) to Admiral (ADM).
8. {needs="officers.new add"} Press **New Officer** at the top right to add an officer. See [Add an officer](#officers-add-officer).

| Tile | What it counts |
|---|---|
| **Officers** | All officers, how many are current and how many are RTD |
| **Appointment** | Officers who reported to a new ship this year, and the appointment batches still open |
| **Disciplinary** | Cases waiting for a decision, and cases concluded this year |
| **Retirement** | Officers retired this year, and officers waiting in a proposal |
| **Appraisals** | Appraisals recorded this month, and the appraisal periods still open |

> **Tip:** You see a tile only if your role may open the page it counts. A smaller Dashboard is not a fault.

```shot dashboard-overview
open: #dashboard
as: admin
crop: #app-main
height: 330
marks:
  1: css div.rounded-card:has(a[href="#disciplinary/pending"]) | A tile: the line at its foot opens the page it counts
```
