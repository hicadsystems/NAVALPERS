---
title: Static Tables
summary: Keep the lists that other screens pick from, such as ships, branches, offences and courses.
order: 100
module: tables
---

Static Tables are the lists the other screens choose from: the ships, the branches, the offences, and so on. A table has its own tab under **Static Tables**. Every tab works the same way. You may open only the tabs your role allows, and use only the buttons it allows.

The twenty-two tabs are, in order: **Appointment**, **Rank**, **Ships/Establishments**, **Branch**, **Commands**, **Staff Branch**, **Specialisation**, **Blood Group**, **Genotype**, **Country**, **States**, **Local Government**, **Institution**, **Training**, **Exit Type**, **Entry Mode**, **Disciplinary Offence**, **Disciplinary Sanction**, **Languages**, **Relationship**, **Appraisal Ratings** and **Qualification**.

## How Every Table Works {#tables-engine needs="tables.ships view"}

Each tab is a searchable list, 25 rows to a page. Press **Edit** at the end of a row, or the add button at the top, to change it. Every change is kept in the Audit Trail.

![A static table](shot:tables-ships-list)

### Find a value {#tables-find-value needs="tables.ships view"}

1. Open **Static Tables** in the sidebar and press the tab you need.
2. Type words in **Search**. The list narrows as you type.
3. Press **Print List** to print the whole list as a PDF.

### Add a value {#tables-add-value needs="tables.ships add"}

1. Open the tab.
2. Press the add button at the top right. It is named for the table, for example **Add Ship**.
3. Fill in the fields. A field that may stay empty says **(Optional)**.
4. Choose the **Status**: **Active** or **Inactive**.
5. Press **Save**.

A new value goes to the end of its dropdown lists. Every name is unique. A name that already exists is refused.

![The Add Ship dialog](shot:tables-add-ship)

### Edit a value {#tables-edit-value needs="tables.ships edit"}

1. Press **Edit** at the end of the row.
2. Change the fields.
3. Press **Save**.

### Delete a value {#tables-delete-value needs="tables.ships delete"}

1. Press **Edit** at the end of the row.
2. Press **Delete**.
3. Confirm.

If the page says **This ... is in use** and names where, for example **(5 officers)**, the value cannot be deleted because records hold it. Make it **Inactive** instead. An inactive value leaves the dropdown lists, and the records that hold it still show it.

> **Important:** Never delete a value to hide it. Make it **Inactive**. Deleting is for a value added by mistake that nothing uses.

## What Is Special in Each Table {#tables-special needs="tables.ships view"}

| Tab | What is special |
|---|---|
| **Appointment** | What an officer is appointed as on a posting, such as Commanding Officer. A **Code** of up to five letters, and the **Commander** and **Deputy** titles, which may stay empty |
| **Rank** | A **Code** of up to five letters, the short form written before a name, such as `LCDR`, and an **Order**, lowest rank first. The order decides the next rank in Promotion and the order of the rank groups |
| **Ships/Establishments** | A **Type**: **Sea**, **Land** or **Training**, and an optional **Command**. The list shows the name, type, command and status. The description is in the dialog. Appointment uses the active ships, and a posting takes its command from its ship |
| **Branch** | A two letter **Code**, such as `SM`. It appears in the appointment and promotion batch numbers |
| **Commands** | An optional **Unit Code** of up to five letters, such as `WNC`, and a **Description**. Ships and staff branches pick a command |
| **Staff Branch** | May belong to a **Command**. The officer form's Staff Branch list follows the chosen command |
| **Specialisation** | A **Code** of up to 15 characters. It appears in the batch numbers. It may belong to a **Branch** |
| **Blood Group**, **Genotype** | A name, such as `O+` or `AA`, and an optional **Description** |
| **Country** | A three letter **Code**, such as `NGA`, and its **Continent**, **Capital**, **Telephone Code**, **Internet Code** and currency. The list shows the name, code and continent: press a row to see every field and where the country is in use, then **Edit** to change it. See the picture under the table |
| **States** | A **Code**, a **Geo-Political Zone** and a **Country**. The officer form fills the zone from the state |
| **Local Government** | Belongs to a **State**. A name is unique within its state |
| **Institution** | A **Code**, **Location** and **Type**, such as University or Training Base. A course picks one |
| **Training** | A course, with its **Code**, **Institution** and the **Qualification** it awards. Only the name is required |
| **Exit Type** | A two letter **Code**. **Officer Stays Current** says whether the officer stays on the Current list. **Death** marks the exit type that asks for the death documents on [Data Processing](#retirement/process) |
| **Entry Mode** | A **Code** of up to five letters and a **Display Order**, lowest first |
| **Disciplinary Offence** | An optional **Code** and a **Category**: **Conduct**, **Discipline**, **Duty** or **Property**. A case in [Disciplinary Action](#disciplinary/initiate) picks one |
| **Disciplinary Sanction** | A **Severity**: **Minor** or **Major**. A concluded case picks one |
| **Languages** | A name only |
| **Relationship** | A name only. Next of kin entries pick one as their **Relationship** |
| **Appraisal Ratings** | Each grade has a name, a **Code** and a **Scale**, **Character** (A to F) or **Efficiency** (A to D). A code is used once within its scale. The grades feed [Appraisal Input](#career/grading) |
| **Qualification** | A **Code** of up to ten letters, such as `HND`, and its **Type Code** and **Type**, such as `DIP` and Diploma |

![A country's details](shot:tables-country-details)

> **Tip:** The optional codes (Commands' unit code, Disciplinary Offence, Institution, Local Government, Relationship, Staff Branch and Training) may be left empty, but two rows never share a code.

```shot tables-ships-list
open: #tables/ships
as: admin
crop: #app-main
height: 520
marks:
  1: searchbox | Find a value
  2: button "Add Ship" | Add a value
```

```shot tables-add-ship
open: #tables/ships
as: admin
do:
  - click: button "Add Ship"
  - wait: button "Save"
crop: modal
marks:
  1: button "Save" | Save the value
```

```shot tables-country-details
open: #tables/country
as: admin
do:
  - click: css #app-main tbody tr, #app-main div.space-y-2 > button
  - wait: text "Currency Code"
crop: modal
marks:
  1: text "Currency Code" | Every field of the country
  2: button "Edit" | Change it
```
