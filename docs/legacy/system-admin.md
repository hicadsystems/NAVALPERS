# Legacy map: System Administration (5 live pages)

Source tree: `/home/user/navpers` (solution `HPProject.sln`; web project `hpproject/`; Entity Framework layer `HRProjectDAL/`, model `HRProjectDAL/Core/HicadHRProjectModel.edmx`). Paths are relative to it. Procedure and view bodies are not in the repository: where a page reaches one, this file gives its name, the parameters the C# passes, the result columns the C# reads and what the C# does with them, and marks the rule UNCONFIRMED.

No password or connection string is reproduced here. `hpproject/Web.config` holds database passwords (inside both connection strings, `DefaultConnection` and `HicadHRProjectEntities`, and in commented copies), the document-server password (key `InfoPassword`, with a commented duplicate) and the mail account password (key `emailpass`), all in clear text. `Crystal Reports Backup Files/Web.config` is a byte-identical copy. `hpproject/Startup.cs` holds, inside a comment block, a seed for a default administrator account with its password written in clear. Values are deliberately not copied; rotate them all.

## 0. Overview

### 0.1 The menu block

`hpproject/Views/Shared/_menu.cshtml:263-278`. The line `@*@if (User.IsInRole("SystemAdministration")) {*@` (263-264) and its closing `@*}*@` (278) are commented out. The group "System Administration" is therefore outside any role check.

What that means:
- Every signed-in user sees all five items and the group is not tied to any privilege.
- Nothing on the server checks a role either. `SecurityController` has its class attribute commented out (`SecurityController.cs:27`, `//[Authorize(Roles = "Administrator")]`); `RoleManagementController` has none (the two per-action attributes are commented, `RoleManagementController.cs:44, 189`); `AccountController` has `[Authorize]`, which means "signed in" only (`AccountController.cs:24`). The only gate is the global login filter (`hpproject/Global.asax.cs:22`, `GlobalFilters.Filters.Add(new AuthorizeAttribute())`).
- So any signed-in officer can open `/Security/CreateNewUser`, make an account with any role, edit or delete any account, edit any role, and read the audit trail.
- The data API of the audit trail is `[AllowAnonymous]`: it can be read with no sign-in at all (`hpproject/APIController/PersonelController.cs:2148`).
- The one role name that the menu comment names, `SystemAdministration`, guards only the Report group (`_menu.cshtml:247`).

| Menu label | URL | Role | MVC action | View |
|---|---|---|---|---|
| Manage Users | `/Security/CreateNewUser` | none enforced | `SecurityController.CreateNewUser` (`hpproject/Controllers/SecurityController.cs:68` GET, `:106` POST); list `UsersList` (`:695`), `EditUser` (`:206`, `:269`), `DeleteUser` (`:339`, `:363`) | `Views/Security/CreateNewUser.cshtml`, `UsersList.cshtml`, `EditUser.cshtml`, `DeleteUser.cshtml` |
| Manage Roles | `/RoleManagement/roleList` | none enforced | `RoleManagementController.roleList` (`hpproject/Controllers/RoleManagementController.cs:261`); `createRolePriviledgegroup` (`:172`, `:193`); `editrole` (`:325`); `editrolelink` (`:363`) | `Views/RoleManagement/roleList.cshtml`, `createRolePriviledgegroup.cshtml`, `editrole.cshtml` |
| Manage Priviledges (sic) | `/RoleManagement/priviledgelist` | none enforced | `priviledgelist` (`:99`); `addpriviledges` (`:39`, `:48`); `editpriviledge` (`:136`); `editpriviledgePost` (`:146`) | `priviledgelist.cshtml`, `addpriviledges.cshtml`, `editpriviledge.cshtml` |
| Manage Password | `/Security/ResetPasswordServiceNumber` | none (anonymous) | `SecurityController.ResetPasswordServiceNumber` (`:386`, `:396`), `VerifyCode` (`:604`, `:614`), `ResetPassword` (`:643`, `:654`) | `ResetPasswordServiceNumber.cshtml`, `VerifyCode.cshtml`, `ResetPassword.cshtml` |
| Audit Trail | `/Account/AuditTrail` | none enforced (`[Authorize]` only) | `AccountController.AuditTrail` (`hpproject/Controllers/AccountController.cs:166`); `AuditTrailFilter` (`:234`); `DeleteAuditFile` (`:226`) | `Views/Account/AuditTrail.cshtml`, `AuditTrailFilter.cshtml` |

All five controllers are in `HPProject.csproj` (`AccountController` 328, `RoleManagementController` 373, `SecurityController` 375, `SettingsController` 376, `ManageController` 363). Sign-in and sign-out are in section 6; the other controllers and the Memos/Mails question are in section 7.

### 0.2 Switched-off items in this group

None. All five items are live (Manage Priviledges is live in Navpers). The small-screen account block (`_menu.cshtml:30-34`) has dummy links "Profile", "Account Settings" and "Help" to `#`; only "Sign Out" works.

### 0.3 The role names checked

All are `User.IsInRole("...")` in `_menu.cshtml` unless another file is named. A role name here is a privilege name (a row of `AspNetRoles`; see section 2.2).

| Role (privilege) name | Guards | Line |
|---|---|---|
| `UpdateDetails` | Personal Records > Update My Details | `_menu.cshtml:49` |
| `NewOfficer` | Personal Records > New Officers | `:53` |
| `BatchCreation` | Personal Records > Batch Upload | `:57` |
| `FormerOfficerList` | Personal Records > RTD Officers | `:62` |
| `CorrentOfficerList` (sic, the real spelling) | Personal Records > Current Officers List | `:66` |
| `ViewDocument` | Personal Records > View Document (live in Navpers); the "View Document" tab of the officer's record (`Views/Employee/EditPersonel.cshtml:534`) | `:70` |
| `ViewConfidentialDocument` | Personal Records > View Confidential Doc (live); the "Upload Confidential Document" tab (`EditPersonel.cshtml:530`) | `:74` |
| `Appointment` | whole Appointment group (List Of Officers Due, Movement Of Officers, Update New Appointment, Provisional Appointment, Excel Upload, Batch/Signal Content, Report) | `:81` |
| `PromotionProcessing` | whole Promotion group | `:117` |
| `CharacterAssessmentEfficiency` | whole Career & Advancement group (Appraisal input, Appraisal Review) | `:133` |
| `DisciplinaryActions` | whole Disciplinary Action group | `:155` |
| `Discharge` | whole Exit / Retirement group | `:168` |
| `Training` | the Training group (only Excel Upload is live; Training Drafting is left out) | `:187` |
| `StaticTables` | whole Static Tables group | `:202` |
| `SystemAdministration` | whole Report group | `:247` |
| (no check) | Dashboard (`:40`), Personal Records group header (`:42`), System Administration group (`:263`, commented), Log Out (`:281`) | |

Roles inside commented menu blocks (switched off): `SystemAdministration` around Update Manning Requirement (`:86`), `Drafting` around the Special Drafting block (`:107`), `CharacterAssessmentEfficiency` around Personnel Numbers (`:145`), `SystemAdministration` around System Administration (`:263`). A stray live check: `User.IsInRole("AdvancementProcessing")` in `Views/appointings/appointreview.cshtml:173` hides the close-draft block of Movement Of Officers from everyone who lacks a role of that name; the name is not one of the menu's roles, so whether any account holds it is UNCONFIRMED (the same line sits in the dead `Views/draftings/draftreview.cshtml:173`). `Views/Security/UserInRole.cshtml:56` tests `Administrator` on a page nothing links to.

Roles are exact-case strings, read from the cookie claims added at sign-in. A change to a user's roles takes effect at the next sign-in (security-stamp validation is commented out, `hpproject/App_Start/Startup.Auth.cs:35-41`).

### 0.4 The real workflow

| Step | Who | Page | What is written |
|---|---|---|---|
| 1 | an administrator | Manage Priviledges | adds a privilege name and a description (`AspNetRoles`) |
| 2 | an administrator | Manage Roles | makes a role and picks its privileges (`RoleName`, `AspNetRolesGroup`) |
| 3 | an administrator | Manage Users | makes an account: service number, name, rank, e-mail, role, phone; the phone number is the first password (`AspNetUsers`, `AspNetUserRoles` through `updateUserRightsAdd`) |
| 4 | the officer | Sign in | first sign-in is forced to Manage Password because `IsPasswordConfirmed` is false |
| 5 | the officer | Manage Password | asks for an e-mailed code, enters it, chooses a password; `IsPasswordConfirmed` becomes true |
| 6 | anyone | Audit Trail | reads `Tbl_AuditTrail` |

### 0.5 Vocabulary (labels versus columns)

| Screen word | Column or table | Where |
|---|---|---|
| Service Number (create form), Username (sign-in), Official Number (error messages, Audit Trail "Official No", Manage Password) | one value: `AspNetUsers.UserName` = `AspNetUsers.ServiceNumber` | `CreateNewUser.cshtml:25`, `Account/Login`, `AccountViewModels.cs` |
| Rank | `AspNetUsers.Rank` (int, `TitleType.TitleTypeId`) | `SecurityController.cs:125` |
| FirstName (field named `Lastname`) | `AspNetUsers.FirstName` | `CreateNewUser.cshtml:46` |
| Role | `RoleName` row; `AspNetUsers.RolenameID` | |
| Priviledge (sic) | `AspNetRoles.Name`; its description is the column `Discriminator` | `RoleManagementController.cs:181` |
| Phone Number | `AspNetUsers.PhoneNumber`; also the first password | `SecurityController.cs:133` |

## 1. Manage Users (`Security/CreateNewUser`)

| Item | Value |
|---|---|
| View model | `UserInformation` (`hpproject/Models/AccountViewModels.cs`) |
| Identity store | `UserManager<StoreUser>` over `MyIdentityDbContext`, connection key `DefaultConnection` (`hpproject/Infra/Identity/StoreUser.cs`) |
| Role check | none (section 0.1) |
| API calls | none (form posts) |

### 1.1 Fields on Create

| Label | Input | Required | Source | Stored in |
|---|---|---|---|---|
| Service Number | `ServiceNumber` text (placeholder "Rates Service Number", sic) | yes ("Official Number is Required!") | typed; not looked up in the officers' table | `UserName` and `ServiceNumber` |
| Surname | `Surname` | yes (message says "First Name is Required!", wrong) | typed | `Surname` |
| FirstName | `Lastname` | yes (message says "Last Name is Required!") | typed | `FirstName` AND `MiddleName` (bug, `SecurityController.cs:123-124`) |
| Othername | commented out of the form (`CreateNewUser.cshtml:37-41`) | no | | ignored |
| Rank | `Rank` select, `required` | yes | EVERY row of `TitleType` (`SecurityController.cs:85-94`; no officer filter, unlike the Report pages) | `Rank` |
| Email | `Email` | no (`[EmailAddress]` if filled) | typed | `Email` |
| Role | `RolenameID` select | yes | table `RoleName` (`RoleName1` text, `RolenameID` value) | `RolenameID` (bigint, not null) |
| Phone Number | `PhoneNumber` tel | yes, at most 12 characters, `[Phone]` | typed | `PhoneNumber` and the initial password |
| Confirm Phone Number | `ConfirmPhoneNumber` | yes, must equal Phone | typed | not stored |

There is no Department or Specialisation field on the account in Navpers (`StoreUser` has none).

### 1.2 What the POST does (`SecurityController.CreateNewUser`, `[Audit(AuditAction.Create)]`, `:103-204`)
1. `ModelState.IsValid`, else "Unable to Create User Account. Kindly Contact Support".
2. `UserManager.FindByName(ServiceNumber)`; if found: "An Employee Already Exist with the Service Number you Provided. Please Contact your Admin".
3. `CreateAsync` with the phone number as password; `PhoneNumberConfirmed = true`, `IsPasswordConfirmed = false` (`:119-133`). Identity default password rules apply (library default, UNCONFIRMED).
4. On success reads `AspNetRolesGroup` rows of the role and calls function import `updateUserRightsAdd(userId, privilegeName)` once per row (`:145-153`; body UNCONFIRMED: inserts `AspNetUserRoles`).
5. Message "{service number} User Account was Successfully Provisoned. Kindly Login and fill in your Correct Details." and redirect to `UsersList`.
6. On an exception the code reads `ex.InnerException.ToString()` (`:177`), which fails when there is no inner exception.

An account is not created from an officer: no check that the service number exists in `Person`, and nothing copies the name from the officer's record. The two stores are only linked at sign-in by the service number (section 6).

### 1.3 Other actions on the same menu item

| Action | Behaviour |
|---|---|
| `UsersList` (`:695`) | box "Username", exact match on `UserName`, ordered by `Surname`, 25 a page (`PagedList`). Edit and Delete per row |
| `EditUser` (`:206` GET, `:269` POST, `[Audit(Edit)]`) | service number fixed. Updates Surname, FirstName (from `Lastname`), MiddleName (from `Othername`), Rank, Phone, Email, RolenameID. If the role changed: removes each privilege of the OLD role group with `UserManager.RemoveFromRole` (`:303`), adds those of the new one with `updateUserRightsAdd` (`:314`). Password untouched. The Rank list adds the chosen row twice (`:246-251`) |
| `DeleteUser` (`:339` GET, `:363` POST, `[Audit(Delete)]`) | `UserManager.DeleteAsync`: hard delete. POST has no anti-forgery token; no check that it is the signed-in user or the last administrator |
| `Upload` (`:438`, `[Audit(Upload)]`) | not in the menu (`_menu.cshtml:60` commented). Reads the first sheet from row 2, columns 1 to 11 (service number, surname, first name, middle name, rank, phone with `+234` put in front, e-mail, birth date, seniority date, entry mode id, date employed) and INSERTS `Person` rows with `ExitTypeid`, `Departmentid`, `Commandid`, `branchid` all fixed to 1 and `Rateid` from the rank column. Does not create logins (that code is commented). Belongs to Personal Records; not carried over here |
| `UserInRole`, `CreateRole`, `import`, `AuditTrailFilter(DateTime,DateTime)` | leftovers; the first two views are not linked |

### 1.4 Tables and objects

| Object | Use |
|---|---|
| `AspNetUsers` (entity `AspNetUser`; edmx) | columns: `Id`, `ServiceNumber`, `Surname`, `FirstName`, `MiddleName`, `Rank`, `Email`, `EmailConfirmed`, `PasswordHash`, `SecurityStamp`, `PhoneNumber`, `PhoneNumberConfirmed`, `TwoFactorEnabled`, `LockoutEndDateUtc`, `LockoutEnabled`, `AccessFailedCount`, `UserName`, `IsPasswordConfirmed`, `RolenameID` |
| `TitleType` | Rank list |
| `RoleName`, `AspNetRolesGroup`, `AspNetUserRoles` | section 2.2 |
| function import `updateUserRightsAdd(userId, privilege)` | UNCONFIRMED body: adds the user-role row for the named privilege |

### 1.5 Faults not to copy

| Fault | Where |
|---|---|
| First password is the phone number; no random temporary password | `SecurityController.cs:133` |
| FirstName copied into MiddleName on create | `:123-124` |
| Mislabelled messages (Surname says "First Name", FirstName says "Last Name"; "Official" versus "Service") | `AccountViewModels.cs` |
| No role check on any user-admin URL: any signed-in officer can create an administrator | whole controller |
| Account made from typed text, not from an officer | `:106-160` |
| Rank list has every rank, ratings included | `:85-92` |
| Exception handler dereferences a missing inner exception and redisplays without messages | `:175-178` |
| Hard delete by a GET link and an unprotected POST; no self-delete or last-administrator guard | `:339-383` |
| A role change drops every privilege of the old role, including any added one by one | `:298-305` |
| Exact-match username search only | `:704` |

## 2. Manage Roles (`RoleManagement/roleList`)

| Item | Value |
|---|---|
| Role check | none |
| API calls | none |
| Page size | `appSettings` key `pageSize` (`RoleManagementController.cs:265`) |

### 2.1 Pages
- List (`roleList`, `:261`): box `rolename` (exact match), columns RoleName, Description, Details (a dialog listing each privilege description of the role) and Update. Update posts hidden `RolenameID`, `RoleName1`, `RoleDescription` to `editrole`.
- Create (`createRolePriviledgegroup`): Role Name (required), Role Description, Priviledges (multi-select of every `AspNetRoles` row: text `Discriminator`, value `Name`). Refuses the name "System Administrator" (`:197-201`, redirects to an action `Create` that does not exist). No privileges chosen: "Please Select Priviledges". Writes one `RoleName` row (`status` 1, `createdby` = signed-in name, `createddate` now) and one `AspNetRolesGroup` row per privilege. `[Audit(CreateRole)]`.
- Edit (`editrole` shows the form, `editrolelink` saves, `:363-465`, `[Audit(EditRole)]`): same name check; works out the privileges added and removed; inserts new `AspNetRolesGroup` rows; deletes removed ones with function import `deleteRolePriviledgeAttached(roleid, privilegeName)` (body UNCONFIRMED); overwrites `createdby` and `createddate` with the editor and now; then starts a background thread (`UpdatePriviledge.executeUserAttachRole`, `hpproject/Models/AppReusable.cs:583`) that, for every user of the role (view entity `userInRoletoEditViews`, body UNCONFIRMED), runs `updateUserRightsRemove` and `updateUserRightsAdd`. Fire and forget: failures are silent.
- No delete and no deactivate of a role (`status` is always 1).

### 2.2 How roles and privileges are stored

| Term | Table | Columns | Meaning |
|---|---|---|---|
| Role | `RoleName` | `RolenameID` bigint, `RoleName` nvarchar(50) (C# `RoleName1`), `RoleDescription` text, `status`, `createdby`, `createddate` | named bundle of privileges; an account holds exactly one |
| Priviledge | `AspNetRoles` (entity `AspNetRole`) | `Id`, `Name`, `Discriminator` | `Name` is what `User.IsInRole("X")` tests; `Discriminator` holds the human description |
| Role to privilege | `AspNetRolesGroup` | `RoleGroupId`, `RoleNameId`, `ASPNetRolesId` (holds the privilege NAME, not `AspNetRoles.Id`), `markedfordelete` (never read) | the privileges in a role |
| Account to privilege | `AspNetUserRoles` | `UserId`, `RoleId` | what Identity reads at sign-in |
| Account's role | `AspNetUsers.RolenameID` | | remembered so an edit can swap the bundle |

The seed rows of `AspNetRoles`, `RoleName` and `AspNetRolesGroup` are not in the repository. The names in section 0.3 are the names the code tests.

### 2.3 Faults not to copy

| Fault | Where |
|---|---|
| `editrole` fails with a null reference for a role with no privileges (`strPrivinrole` null then `.Contains`) | `RoleManagementController.cs:348` |
| The list view looks a privilege name up in a dictionary and fails when a role points at a name no longer in `AspNetRoles` | `roleList.cshtml`, `roleList` `:297-305` |
| Redirect to a missing action `Create` | `:200`, `:369` |
| Duplicate role names not checked | `createRolePriviledgegroup` |
| No delete or deactivate of a role | whole controller |
| SQL text built by joining strings in `UpdatePriviledge.insertUpdate` (`AppReusable.cs:473`) and `updatePriviledgeDesc` (`:525`): injection risk | `AppReusable.cs` |
| Updates to users run on an untracked thread, no result shown | `:455-456` |
| The link stores the privilege name, so renaming a privilege orphans links | schema |

## 3. Manage Priviledges (`RoleManagement/priviledgelist`)

| Item | Value |
|---|---|
| Role check | none |
| Pages | `priviledgelist` (`:99`): box for the exact privilege name, columns Priviledge, Description, Action; button to `addpriviledges`. `addpriviledges` (`:39`, `:48`, `[Audit(AddPrev)]`): fields Priviledge Name (required) and Priviledge Description. `editpriviledge` (`:136`) shows the form; `editpriviledgePost` (`:146`, `[Audit(EditPrev)]`) changes the description only |
| What Add writes | refuses a name that exists ("Priviledge already exist"); otherwise creates the `AspNetRoles` row through `RoleManager` over `ApplicationDbContext` (a second Identity context, `:70-72`), then sets `Discriminator` with `updatePriviledgeDesc` (SQL built from strings) |
| What it does not do | it does NOT make anything check the new name: a privilege has effect only when some view tests it with `IsInRole`; there is no delete |

Faults: adding a name changes nothing until code uses it; a second Identity context is used; descriptions are written by joined SQL text; the list pages in memory (`:117-129`).

## 4. Manage Password (`Security/ResetPasswordServiceNumber`)

| Item | Value |
|---|---|
| Menu label | Manage Password (also the "Reset Password" link on the sign-in page and the forced redirect after a first sign-in, `AccountController.cs:92`) |
| Role | none: all three actions `[AllowAnonymous]`. It is NOT an administrator function: it resets whichever service number is typed, after an e-mailed code. An administrator cannot set another person's password here |
| Flow | `/Security/ResetPasswordServiceNumber` (enter the Official Number) then `/Security/VerifyCode` (enter code) then `/Security/ResetPassword` (new password and confirm) then the sign-in page |
| Audit | each POST is logged by `[Audit]` as `reset`, `verify`, `resetP` |

Step 1 (`:396-435`): `FindByNameAsync`; not found: "Invalid Official Number. Please Contact your Admin". Else a code `rnd.Next(100000, 200000)` (always six digits starting with 1, `System.Random`), kept in `Session["userToReset"]` and `Session["verificationCode"]`; if the account has an e-mail the message goes by `SendEmailNotification` (`:728-755`, subject "Password Verification Code", from-name text "Nigerian Navy"). Whatever happens it says "An Email Notification Was sent to your Email address." and goes to the code page. The text-message call is commented out.

Mail settings: configuration KEYS `emailaddress` (the mail account name), `emailpass` (its password: present in `Web.config`, value not recorded) and `emailSender` (the from address). The mail host name and port 587 with SSL are written in the code, not in configuration (`SecurityController.cs:750-752`); there is no configuration key for the host.

Step 2 (`:614-640`): compares the typed code with the session code; wrong: "Invalid Verification Code"; right: redirect. Nothing records that the code was verified.

Step 3 (`:654-692`): takes the user from `Session["userToReset"]` only, hashes the password with `new PasswordHasher()` directly (bypassing the password validator), sets `PasswordHash` and `IsPasswordConfirmed = true`, `UpdateAsync`, clears the two session keys, redirects to sign-in with "Password Resset was Successful. Please Login to Continue". Rules from `ResetPasswordViewModel`: password 6 to 100 characters, confirmation must match.

Faults not to copy: step 3 checks only that a service number is in the session, so after step 1 anyone can open `/Security/ResetPassword` directly and set the password (account takeover with a service number); no code expiry, no attempt limit; `System.Random`; an officer with no e-mail gets no code and is stuck (every new account made without an e-mail); a mail failure is swallowed yet the page claims success; the audit filter writes the posted password and code into the audit row (section 5.4); there is no Change Password for a signed-in user (`ManageController` is empty, section 7).

## 5. Audit Trail (`Account/AuditTrail`)

### 5.1 The page (`Views/Account/AuditTrail.cshtml`; `AuditTrail2.cshtml` is a near copy nothing links to)
- `AccountController.AuditTrail` (`:166-171`) first calls function import `navper_edit_audit()` (no parameters, no result, body UNCONFIRMED; `HicadHRProjectModel.Context.cs:884`) on every page load, then shows the page. What it edits is not known.
- Filters: User ID (`UserId`), Official No (`svcno`), button Process (reloads the grid); From Date and To Date (`yyyyMMdd`, 8 characters) with a second Process button (same element id) that opens `AuditTrailFilter`; a "Delete Audit File" button.
- Grid: DataTables server side, `GET api/Personel/getListofAudit?sEcho&iDisplayStart&iDisplayLength&UserId&svcno` (`PersonelController.cs:2148-2187`, `[AllowAnonymous]`). Columns User ID, User Affected, Action, DateTime, IP Address, Browser, URL, Data; export buttons copy, excel, pdf, csv.
- Repository (`HRProjectDAL/APIImplementationRepository/IPersonReportImplementation.cs:466-478`): view entity `GetAuditTrails` filtered by `UserId` and `UserIdAffected`, newest first, `Skip/Take`; the count loads the whole view and ignores the filters.
- `AuditTrailFilter(fromdate, todate)` (`:234`): `Audit.GetListOfAudit` (`Models/AccountViewModels.cs:228`) calls function import `FN_getAuditTrailByDate` (procedure `getAuditTrailByDate`, returns `Tbl_AuditTrail` rows; filters on the text `Activitydate`; UNCONFIRMED) and prints a plain list.

### 5.2 What is logged
Tables: `Tbl_AuditTrail` (`AuditId`, `SessionID`, `IpAddress`, `Activitydate` text `yyyyMMdd`, `ActivityTime`, `Browser`, `UrlAccessed`, `UserId` (the sign-in name), `Action`, `Data`, `UserIdAffected`) is the only table written. `AuditTrail` (`Id`, `AuditTypeActionId`, `AlterationTableId`, `ChangedByPersonId`, `AffectedPersonId`, `AffectedRowId`, `NewRowCreated`, `CreatedDate`, `CreatedBy`, `IsActive`) and `AuditTypeAction` (`Id`, `Name`, `Description`, `IsActive`) are in the model but no compiled code writes or reads them; `Helper/AuditAttribute.cs` and `Helper/Auditclass.cs` are not in `HPProject.csproj` (only `Helper/AuditAction.cs` is, `csproj:408`).

Two ways rows are written:
1. Attribute `[Audit(AuditAction.X)]` (`hpproject/Filters/AuditAttribute.cs`, `OnActionExecuting`, so the row is written BEFORE the action runs, saved or not). It stores a new id, `SessionID` "NA", the address (`HTTP_X_FORWARDED_FOR` or the host address), the time, the date text, the browser type, the raw URL, the sign-in name or "Anonymous", the enum name and `Data` = XML of all posted form and query-string fields (this includes passwords and codes). `UserIdAffected` is never set.
2. Manual `Tbl_AuditTrail` inserts through `AuditServiceImpl.LogAudit` (after success, with `UserIdAffected` = the officer's service number, `Data` = JSON of the posted object).

`[Audit]` live uses: `SecurityController` (`Create`, `Edit`, `Delete`, `reset`, `verify`, `resetP`, `Upload`); `AccountController` (`LogOut`, `DeleteAuditFile`; the Login attribute is commented, `:58`); `RoleManagementController` (`AddPrev`, `EditPrev`, `CreateRole`, `EditRole`); `AppointingsController` (`AddNewAppoint` x2, `AppointWEFDate`, `CloseDraft`, `RemoveAppoint` x3, `SaveNewAppoint`); `PromotionController` (`AddNewPromotion`, `ClosePromotion`, `RemovePromotion`, `UpdateNewPromotion` x2); `EmployeeController` (`CreateEmp`); `TrainingDraftController` (4 actions, left out); API `PersonelController` (6 actions; an MVC filter on a Web API action is ignored, UNCONFIRMED framework behaviour). Dead: `draftingsController`, `AdvancementController` (not in the project file). Manual inserts: `PersonelController` API (25 calls), `DeciplineController` (3), `DischargeAPIController` (3), `DraftingAPIController` (2), `PromotionController` (3), `AppointingsController` (2), `EmployeeController` (1), `AccountController.Login` (1: written only when the model is invalid, so successful and failed sign-ins are not logged). `AuditAction` (`Helper/AuditAction.cs`) has about 110 members; only those above are emitted.

Not logged: a successful or failed sign-in, role and privilege changes as outcomes, Static Table changes (no audit in the static table controllers), a password reset completing as a result.

### 5.3 Delete Audit File (hazard)
`AccountController.DeleteAuditFile` (`:226-232`, GET, `[Audit(DeleteAuditFile)]`) calls function import `DeleteTrainingDraft()` (no parameters, body UNCONFIRMED) and returns to the page. The name suggests it removes training-draft data, not audit rows; the button says "Delete Audit File". No confirmation; any signed-in officer can press it. Not carried over.

### 5.4 Faults not to copy

| Fault | Where |
|---|---|
| Passwords and reset codes written in clear into `Data` | `Filters/AuditAttribute.cs` (`SerializeRequest`) |
| Row written before the action runs: logs attempts, not outcomes | same |
| `UserIdAffected` empty on attribute rows, so the Official No filter finds only manual rows | |
| Count ignores the filters and loads the whole table | `IPersonReportImplementation.cs:478` |
| Audit data readable with no sign-in | `PersonelController.cs:2148` |
| A procedure of unknown effect (`navper_edit_audit`) runs on every page view | `AccountController.cs:168` |
| Date filter takes raw `yyyyMMdd` text; two buttons with the same id | `AuditTrail.cshtml` |
| IP hard-coded in manual rows; `SessionID` always "NA" | |

## 6. Sign-in, sign-out, session

| Item | Value |
|---|---|
| URL | `/Account/Login` (anonymous, anti-forgery token) |
| Fields | Username (the service number) and Password; both required ("Username Is Required", "Password Is Required"); link "Reset Password" to Manage Password |
| Check | `UserManager.FindAsync(username, password)` (`AccountController.cs:68`). By service number only: no e-mail sign-in. Wrong: "Invalid Username or Password." |
| Lock-out | not used: the failure counter and lock-out columns exist but nothing reads them |
| On success | `SignInAsync(user, isPersistent: true)` (`:71`, `:143-150`); `setLoggedinInfo` keeps `Session["userInfo"]` (id, service number, e-mail, user name); `getEmployeeFullInfo(user.ServiceNumber)` sets `Session["personid"]` to the officer's id, or 0 when no officer has that service number |
| Redirect | to `returnUrl` or `Home/Index` when `IsPasswordConfirmed`; otherwise to Manage Password |
| Sign out | `Account/Logout` (GET link, `[Audit(LogOut)]`, `:152-163`): `SignOut`, `Session.Abandon`, back to sign-in |
| Session | `Web.config` `sessionState mode="InProc" timeout="350"` (minutes); `authentication mode="None"` (cookie by OWIN); the cookie is persistent; cookie expiry not overridden (library default, UNCONFIRMED) |
| Password rules | the stricter `ApplicationUserManager` (length, digit, case, symbol, 5 tries) is defined in `App_Start/IdentityConfig.cs` but not used; controllers build a plain `UserManager<StoreUser>`, so library defaults apply (UNCONFIRMED). The hash is the Identity v2 hasher, which another hasher cannot verify: imported accounts need a reset |
| Maintenance banner | not in Navpers: no `checkMaintenance` filter, no `maintenance`, `message1` or `message2` keys |
| Role seeds | `Startup.cs` has a commented seed for an "Administrator" role and account (its password is in that comment); not active |

Other Identity pages in `Views/Account` (Register, ForgotPassword, ConfirmEmail, SendCode, ExternalLogin*) are the project template and are not reachable from the menu.

## 7. Settings, Manage, Memos and Mails, document server

| Item | Finding |
|---|---|
| `SettingsController` (`hpproject/Controllers/SettingsController.cs`, 29 lines) | `Index`, `Setup` (GET) and `Setup` (POST) each only `return View()`. There is no `Views/Settings` folder, no menu item and no table, so the pages would fail. Navpers has no Settings page |
| `ManageController` (386 lines) | the class has `[Authorize]` and every action is commented out. The views in `Views/Manage` are template leftovers. So a signed-in officer cannot change their own password; the only way is Manage Password (e-mailed code). `Views/Shared/_LoginPartial.cshtml:10` links to `Manage/Index`, which has no action |
| Memos / Mails | none: no table, controller, menu item or dashboard tile (see `reports.md` section 4) |
| `InfoRoutersController` (381 lines, views `InfoRouters/Index`, `InfoAuth`) | document-server integration for View Document and View Confidential Doc: signs in to an outside document service with the configuration keys `InfoUserName` and `InfoPassword` (password present, not recorded), uses `InfoUrl`, `InfoUrl2`, `InfoUrl3`, keeps `Session["AuthenticationTicket"]`, creates a folder per officer, lists, uploads and downloads documents. Belongs to Personal Records; no role check inside |
| `ExplorerController` (135 lines) | its actions are commented out |
| Configuration key names in `Web.config` appSettings | `webpages:Version`, `webpages:Enabled`, `ClientValidationEnabled`, `UnobtrusiveJavaScriptEnabled`, `getallcountries`, `DraftindBatchPrefix`, `TrainingBatchPrefix`, `AdvanceindBatchPrefix`, `InfoUserName`, `InfoPassword`, `InfoUrl`, `InfoUrl2`, `InfoUrl3`, `emailaddress`, `emailSender`, `emailpass`, `createcountry`, `createcountries`, `pageSize`. Connection strings: `DefaultConnection` (Identity), `HicadHRProjectEntities` (the model). Values withheld |

## 8. The rules in one list
1. An account has one service number (its user name), one rank and one role; a role is a set of privilege names (section 2.2).
2. A privilege has effect only where a view tests its name (section 0.3).
3. The first sign-in after an account is made must go through Manage Password.
4. The initial password is the phone number given when the account was made.
5. A role change is applied by removing the old role's names and adding the new ones.
6. The name "System Administrator" is reserved against creating or editing a role of that name.
7. No procedure body is available: `updateUserRightsAdd`, `updateUserRightsRemove`, `deleteRolePriviledgeAttached`, `getAuditTrailByDate`, `navper_edit_audit`, `DeleteTrainingDraft` and the views `GetAuditTrail`, `userInRoletoEditView` are UNCONFIRMED.

## Differences from CIRERMS

### Terminology

| Point | Navpers evidence | NAVALPERS evidence | Verdict |
|---|---|---|---|
| Login name is the service number (labels "Username", "Service Number", "Official Number", "Official No") | `AccountController.cs:68`; `CreateNewUser.cshtml:25`; `AuditTrail.cshtml` | `src/modules/users/users.service.js:94-95` (official number) | RENAME to the officers' personnel number once WP0 confirms the word |
| Role names `NewOfficer`, `FormerOfficerList`, `CorrentOfficerList`, `Appointment`, `PromotionProcessing`, `Training` (CIRERMS had New Ratings, Former Ratings, Drafting, Advancement) | `_menu.cshtml:53, 62, 66, 81, 117, 187` | privilege keys in `src/modules/users/users.module.js:15` and the other module manifests | RENAME: no old role name is kept; NAVALPERS uses screens and actions |
| "Priviledge", "Previledges List" (sic) | `_menu.cshtml:270`; `priviledgelist.cshtml:15` | `src/modules/access/access.module.js:14` ("Manage Roles") | RENAME (spell privilege) |
| Rank is an account field and lists every rank | `SecurityController.cs:85` | not an account field: the name comes from the officer | CHANGE |
| Message says "Official Number", field says "Service Number" | `AccountViewModels.cs`; `CreateNewUser.cshtml:25` | one word everywhere | RENAME |

### Behaviour

| Point | Navpers evidence | NAVALPERS evidence | Verdict |
|---|---|---|---|
| The group is outside any role check; no server check anywhere | `_menu.cshtml:263-278`; `SecurityController.cs:27`; `Global.asax.cs:22` | every route needs a privilege: `src/modules/users/users.routes.js:17-52`, `access.routes.js:5-40`, `audit.routes.js:15-33` | CHANGE (enforce); `docs/PLAN.md` 9d |
| An account is made from typed text | `SecurityController.cs:106-160` | every account belongs to an officer: official number required, officer must exist and have no account (`users.service.js:92-95`; migrations `20261120_030100_users_require_rating.sql`, `030200_users_name_from_rating.sql`) | KEEP |
| First password = phone number | `SecurityController.cs:133` | random one-time password shown once (`users.service.js:141`, `:206-218`) | KEEP |
| Reset: e-mailed 6-digit code in session, no verified flag, no expiry | `SecurityController.cs:396-435, 614-692` | code kept as HMAC, 10 minutes, used once, 5 tries, 3 codes an hour, same answer for any number (`src/modules/auth/auth.reset.js:9-12`, `:24`) | KEEP |
| Mail account by keys `emailaddress`, `emailpass`, `emailSender`; host in code | `SecurityController.cs:728-755` | environment `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` (`src/config/index.js:63-67`) | KEEP |
| No sign-in throttle, no lock-out | `AccountController.cs:68` | 25 failures per address per 15 minutes (`src/modules/auth/auth.throttle.js:12-13`) | KEEP |
| No Change Password, no screen lock; persistent cookie, 350-minute session | `ManageController.cs` (empty); `Web.config` `sessionState` | change password (`auth.routes.js:119`, `auth.service.js:211`); lock and unlock (`auth.routes.js:136, 145`); idle lock (`auth.service.js:116-137`) | KEEP |
| Delete user is a hard delete | `SecurityController.cs:363-383` | deactivate and reactivate, never the last administrator, never yourself (`users.service.js:183-195`) | KEEP |
| A role is a named bundle of privilege NAMES; an account holds one; user rights copied by procedure | `RoleManagementController.cs:172-465`; `AspNetRolesGroup` | `roles`, `privileges`, `role_privileges` (`20261120_010000_create_roles_privileges.sql`); Administrator has `full_access` and cannot be edited (`access.service.js:197`) | KEEP |
| Role edits pushed to users on a background thread | `RoleManagementController.cs:455-456` | privileges read through the role at every request (UNCONFIRMED: `access.repo.js`, not read) | KEEP |
| Manage Priviledges adds names; nothing enforces a new name | `RoleManagementController.cs:39-169` | catalogue filled from each module's manifest (`20261120_010000_create_roles_privileges.sql`, header comment) | CHANGE: page covered by Manage Roles' grid (PLAN 4, 9d); size S |
| Appointment's close block shown only to a role named `AdvancementProcessing` | `Views/appointings/appointreview.cshtml:173` | none | CHANGE: give batch closing an `approve` privilege |
| Audit: row before the action, posted passwords in `Data`, list open to anyone | `Filters/AuditAttribute.cs`; `PersonelController.cs:2148` | one row per saved change in the same transaction, secrets never stored, sign in, sign out, lock, unlock logged (`20261120_010300_create_audit_trail.sql`, header comment) | KEEP |
| Audit filters: raw `yyyyMMdd` text, user id, official number | `AuditTrail.cshtml` | from and to (`YYYY-MM-DD`), user, action, table, record (`src/modules/audit/audit.service.js:27-51`) | KEEP |
| `navper_edit_audit()` runs on every Audit Trail view | `AccountController.cs:168` | none | CHANGE: ask what it edits; do not copy |
| "Delete Audit File" runs `DeleteTrainingDraft` | `AccountController.cs:226-232` | no purge | KEEP (do not carry over) |
| Account carries Rank; no Specialisation | `StoreUser.cs` | account has an optional Specialisation (`20261120_030000_users_admin.sql`) | CHANGE: decide whether officers' accounts keep it |
| No maintenance banner or keys | no `checkMaintenance`, no `maintenance` key | none | KEEP (do not rebuild) |
| No Settings page (empty controller) | `SettingsController.cs:11-28` | Settings holds the due-rule numbers (`src/modules/settings/settings.groups.js:36-71`; privilege `admin.settings`, `settings.module.js:15`) | ADD: the officers' due rules need their own numbers |

### Pages Navpers has and NAVALPERS lacks
- Manage Priviledges as a separate page (covered by Manage Roles' grid).
- Users Upload (`SecurityController.cs:438`): switched off, not carried over.

### Pages NAVALPERS has and Navpers lacks
- Settings, Change Password, Lock Screen, one-time password for administrator resets (`users.routes.js:52`), deactivate and reactivate.
