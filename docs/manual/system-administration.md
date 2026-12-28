---
title: System Administration
summary: Manage accounts, roles and their privileges, reset passwords, read the Audit Trail and set the due rules.
order: 120
module: admin
---

System Administration is for the people who look after who may use NAVPERS and what they may do. It has five pages: **Manage Users**, **Manage Roles**, **Manage Password**, **Audit Trail** and **Settings**.

Every person has one **account**. The account belongs to an officer, and its user name is the officer's Service Number. Every account has one **role**. A role is a set of **privileges**. A privilege is one action (**View**, **Add**, **Edit**, **Delete** or **Approve**) on one screen. The server checks the privileges on every request, and the screens hide what a person may not use.

## Manage Users {#admin-users screen=admin.users}

The page lists the accounts with the user name, the name, the role, **Two-Step** (**On**, or **Not Set Up** for an account that sets it up at its next sign-in) and the status. An account locked after too many wrong tries shows **Locked**. Search by name or number, and filter by role and by active state. A warning at the top says when fewer than two active administrators have two-step sign-in, since only an administrator can reset another's.

Every change on this page asks **Confirm It Is You** first (see [Confirm It Is You](#getting-started-confirm-it-is-you)).

![Manage Users](shot:admin-users-list)

### Add an account {#admin-add-account needs="admin.users add"}

1. Open [Manage Users](#admin/users).
2. Press **Add Account**.
3. Find the **Officer**. Type the Service Number or name. Officers that already have an account are not listed. The Service Number becomes the user name.
4. Choose the **Role**.
5. Choose the **Specialisation** if the person should see only one department's batches and approvals. It is optional.
6. Type the **Phone** and **E-mail** if you have them. They are optional.
7. Press **Add Account**.
8. Read the one-time password. It is shown once. Give it to the person.

The person chooses their own password at the first sign-in.

> **Important:** The one-time password is shown only once and is kept nowhere. Write it down only to give it to the person, and never share it by any other way.

![The Add Account dialog](shot:admin-add-account-dialog)

### Edit an account {#admin-edit-account needs="admin.users edit"}

1. Press the account in the list.
2. Press **Edit**.
3. Change the **Role**, the **Specialisation**, the phone or the e-mail.
4. Press **Save**.

### Deactivate or reactivate an account {#admin-deactivate-account needs="admin.users edit"}

1. Press the account.
2. Press **Deactivate**. The dialog says the person's sessions end now and they cannot sign in until the account is reactivated.
3. Press **Deactivate** again to confirm.
4. To bring the account back, press the account and press **Reactivate**, then confirm.

Nothing is deleted. An officer who is retired has the account turned off by the system.

### Reset a password from the account {#admin-reset-from-account needs="admin.users edit"}

1. Press the account.
2. Press **Reset Password**.
3. Press **Reset Password** again to confirm. A one-time password is made and shown once.

A reset changes the password only. The person still signs in with the code from their authenticator app.

### Unlock an account {#admin-unlock-account needs="admin.users edit"}

An account locks after 5 wrong tries in a row, for 15 minutes (both are in Settings, **Sign-In Security**). The account shows **Wrong Tries in a Row** and **Locked Until**.

1. Press the account. It shows **Locked**.
2. Press **Unlock**.
3. Press **Unlock** again to confirm. The wrong tries are cleared and the person can sign in now.

If every administrator is locked out, the server's administrator runs `npm run admin:unlock` (docs/runbooks/keys.md).

### Reset two-step sign-in {#admin-reset-two-step needs="admin.users edit"}

When a person has lost both their phone and their recovery codes:

1. Press the account.
2. Press **Reset Two-Step**.
3. Press **Reset Two-Step** again to confirm. The person's sessions end and their recovery codes stop working. They set two-step sign-in up again at their next sign-in.

Nobody can reset their own two-step sign-in here: use **Two-Step Sign-In** in the account menu to move it to a new phone.

## Manage Roles {#admin-roles screen=admin.roles}

The page lists the roles with their description, the number of users and the access. The **Administrator** role holds every privilege and is shown as **Full Access**.

![Manage Roles](shot:admin-roles-list)

### Read a role {#admin-read-role needs="admin.roles view"}

1. Open [Manage Roles](#admin/roles).
2. Press a role. The privilege grid opens. Every module's screens are grouped under the module, with only the actions each screen has.
3. A pressed button is a privilege the role holds.

### Add a role {#admin-add-role needs="admin.roles add"}

1. Press **Add Role**.
2. Type the **Role Name**. A **Description** is optional.
3. Press the privileges the role needs. Press **Select All** at a module to take all of its privileges.
4. Press **Add Role**.

### Change or delete a role {#admin-edit-role needs="admin.roles edit"}

1. Press the role.
2. Press privileges to turn them on or off. **Clear** turns off a module's.
3. Press **Save**.
4. {needs="admin.roles delete"} To remove a role no one uses, press **Delete** and confirm.

> **Tip:** Give a role only what its people need. A person who may not open a screen never sees its menu, tab or buttons, and the server refuses the request.

## Manage Password {#admin-password screen=admin.password}

Use this page when someone cannot sign in because they forgot their password. It finds the account without opening Manage Users.

![Manage Password](shot:admin-password-page)

### Reset a password {#admin-reset-password needs="admin.password edit"}

1. Open [Manage Password](#admin/password).
2. Find the **Officer**. Only officers that have an account are listed.
3. Press the **Reset Password** button and confirm.
4. Read the one-time password. It is shown once.
5. Give it to the person.

A one-time password is made and kept nowhere. The person's sessions end now. At the next sign-in they choose their own password before anything else opens.

## Audit Trail {#admin-audit screen=admin.audit}

The Audit Trail records every action and every saved change: who, when, what, which table and record, and what changed field by field. It also records every sign in, sign out, lock and unlock. It lists the newest first, 25 to a page.

The **Officer** column shows the officer a change belongs to: a change to the officer's record, documents, postings, promotions, appraisals, cases or retirement. A sign in, a change to an account, a static table or a setting has no officer and shows **-**. Entries made before the column was added show **-** too.

![The Audit Trail](shot:admin-audit-page)

### Search the Audit Trail {#admin-search-audit needs="admin.audit view"}

1. Open [Audit Trail](#admin/audit).
2. Choose an **Action** or a **Table**.
3. Find an officer in **Officer** to see only the changes that belong to that officer. Type a user name in **Performed By**, or a part of a record's key in **Record Key**.
4. Type dates in **From** and **To**, as dd/mm/yyyy.
5. Press **Search**. Press **Reset** to clear the filters.
6. Press a row to see the entry: who, the time, the table and record, the officer, the address, and **What Changed** with the **Before** and **After** of each field.

## Settings {#admin-settings screen=admin.settings}

Settings holds the numbers behind the due rules. There is one card each for **Appointment**, **Promotion** and **Exit / Retirement**, and a **Sign-In Security** card: the wrong tries in a row before an account locks (3 to 10), the minutes it stays locked, and the minutes **Confirm It Is You** lasts (up to 60). A note at the top says they are stand-in rules until the real ones are confirmed. A change applies at once, everywhere the rule is used, and the Audit Trail keeps it.

Each card has two parts, each with its own **Edit**: a table with one value for each rank, then the colour bands of the pill. Under them, **Changes** lists every change made to the card, or says **No change since the starting values were set**.

![Settings](shot:admin-settings-page)

### Change a rule {#admin-change-setting needs="admin.settings edit"}

1. Open [Settings](#admin/settings).
2. Find the card and the part to change: the values by rank, or the colour bands.
3. Press **Edit** beside that part.
4. Change the numbers. Each must be a whole number in the range the line under the field gives.
5. Press **Save**.
6. Read the list of changes in **Change ... Settings?**, then press **Change**.

| Card | The values by rank | The colour bands |
|---|---|---|
| **Appointment** | **Months on a Ship** before an officer is due | **Duration on current ship**: green up to, amber up to; above it the pill is red |
| **Promotion** | **Months in Rank** before an officer is due, counted from the Seniority Date. An Admiral has no next rank | **Months in Rank**: green up to, amber up to; above it the pill is red |
| **Exit / Retirement** | The **Age** and the **Years of Service** at which an officer is due; either one makes the officer due. Years count from the Date of Commission | **Age and Years of Service**: where amber and red start, for the age and for the years |

Below the value that makes an officer due, the figure shows without a colour.

If the dialog refuses a number, read the line under the field. For example, the amber limit must be higher than the green limit. If nothing changed, the dialog closes and says **Nothing has changed**.

```shot admin-users-list
open: #admin/users
as: admin
crop: #app-main
height: 520
marks:
  1: button "Add Account" | Add an account
```

```shot admin-add-account-dialog
open: #admin/users
as: admin
do:
  - click: button "Add Account"
  - wait: button "Add Account"
crop: modal
```

```shot admin-roles-list
open: #admin/roles
as: admin
crop: #app-main
height: 520
marks:
  1: button "Add Role" | Add a role
```

```shot admin-password-page
open: #admin/password
as: admin
crop: #app-main
height: 440
```

```shot admin-audit-page
open: #admin/audit
as: admin
crop: #app-main
height: 560
```

```shot admin-settings-page
open: #admin/settings
as: admin
crop: #app-main
height: 560
```
