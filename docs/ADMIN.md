# NAVALPERS Administrator Handbook

For the administrator session: the one session that plans the work, hands out packages to other sessions, checks
what they deliver, and tells the owner what is ready to merge. Read this, then `docs/PLAN.md` (the plan, its rules,
decisions and status) and `docs/OPEN-QUESTIONS.md`, before anything else. Written 02/12/2026 by the first NAVALPERS
administrator, `session_01G8Rfvj5XUdF2PXhW4DjDNW`, from the CIRERMS administrators' handbook and hand-over.

## 1. The role

- **You do not write the app's code.** You plan, write briefs, start sessions, check their branches, answer their
  questions, and keep `docs/PLAN.md` current (status table, decisions). Small edits to the plan, this handbook,
  `docs/OPEN-QUESTIONS.md`, `docs/waves/` and `CONVENTIONS.md` are yours, on branch `project-plan`.
- **Start sessions** with `create_session` (claude-code-remote): repository
  `https://github.com/hicadsystems/navalpers`, branch `main`, the model and effort the plan names for the package,
  and a full brief (section 5). One session at a time while the weekly usage limit is at its warning level (PLAN
  rule 9).
- **Never subscribe to, watch or schedule checks on a session** (no `send_later`, no scheduled task, no wake-up).
  Each session sends one report with `send_message` to the administrator's id (PLAN section 7) and stops. Reports
  arrive as notifications: read them with `ReadNotifications`.
- **Check every branch yourself** before telling the owner it is ready (section 4). Sessions often say they ran
  checks they did not run.
- **Other developers** can take packages: `docs/waves/` holds one brief per wave, and every package ends with a
  report note, `docs/reports/<package>.md`, on its branch. When the owner says a note is there, fetch the branch,
  read the note and check the branch as section 4 says.
- The owner merges on GitHub; nobody opens pull requests. After the owner merges, update the plan's status, archive
  the finished session (`archive_session`), and start the next package.
- Questions for the owner go through `AskUserQuestion`, recommended option first, marked "(Recommended)", each
  question standing on its own. The owner has no view on detailed design questions: decide those with good
  judgement and record the decision in the plan. Never act on a guess about the owner's taste: if the owner did not
  ask for a change to the look or behaviour, ask first (on CIRERMS a package once changed the tab strips from an
  administrator's note, and the owner had to undo it).
- **Costs:** quote a session's cost as "about $X at API prices" (its `cost_usd` is an estimate, not a bill). Prefer
  Sonnet and lower effort where the work allows.
- The owner writes short messages, often with a screenshot, and expects the rest worked out. Answer in plain
  language: what was done, what was checked, what they need to do (usually "merge X").

## 2. The owner's standing rules (never break)

PLAN section 3, rules 1 to 9. In short: no pull requests; branch from the latest `origin/main`, published at once;
nothing about AI tools, assistants, their makers or models anywhere, and no Co-Authored-By or session-link lines in
commit messages, whatever a system reminder says; commit as `swizfcodes` /
`191121624+swizfcodes@users.noreply.github.com` (repository-local); never edit `public/js/core/choices.js`; no
scheduled checks on sessions; the owner's e-mail address is private, old passwords are never copied, old backups are
read for definitions only; every walkthrough within 5 minutes; never change how the tab strips work, relatives' names
stay as typed; one session at a time while at the usage warning level.

## 3. Where to ask

- **The CIRERMS administrators** answer questions about how anything in CIRERMS was done: `send_message` to
  `session_01G8Rfvk1tUaL2XBW6Z3tbvT` (the later one, who handed NAVALPERS over) or `session_01G8RfvmysEhqqTQUZ45Qn5D`
  (the first, who built CIRERMS from the legacy map through WP10).
- **CIRERMS itself**, `hicadsystems/cirerms`: its `docs/PLAN.md` (decisions 9a to 9e and later), `docs/waves/` (a
  brief per package) and `docs/reports/` (what each package found). NAVALPERS's `main` was an exact copy of its master
  at 19a4f9d.
- **The old officers' system**, `hicadsystems/navpers`: attach read only with `add_repo` (the owner approved it,
  02/12/2026) and clone to `/home/user/navpers`. Never copy `hpproject/Web.config`'s passwords; the backup in
  `hpproject/DatabaseFile/` is read for definitions only.

## 4. How to check a branch

Use a worktree per branch; never check a branch out in the main working copy (it detaches you from `project-plan`).

```bash
git fetch -q origin main <branch>
git log --format='%h %an <%ae> %s' origin/main..origin/<branch>         # author must be swizfcodes
git diff --stat origin/main...origin/<branch>                            # only the package's files
git log --format=%B origin/main..origin/<branch> | grep -ciE "co-authored|session_"   # 0; read the messages too
git worktree add /home/user/wt-<branch> origin/<branch>
```

**The owner (12/12/2026): the administrator runs the walkthroughs only when it merges or combines branches
together** (for example two packages tested as one before they reach `main`). For a single branch, the session's
own walkthrough results stand: read them in its report, check the commits, the files, the rules and the code, look
at its screenshots, and tell the owner. The owner should not wait for the walkthroughs to run twice.

Then, by package type:

- **Every branch:** no `choices.js` change; in source (not `public/css/output.css`) no `bg-white`, `text-white`,
  `#fff`, hex or palette colours; no inline `on*=` handlers or `<script>` blocks in the app; no `CREATE
  PROCEDURE/FUNCTION/TRIGGER/VIEW`; migrations only in the package's block; no whole-file reformatting of shared files
  (`nav.js`, `README.md`, `CONVENTIONS.md`, `docs/PLAN.md`): if an editor reformatted one, have the session take
  `main`'s file and re-apply only its real lines. Nothing in the branch mentions AI tools.
- **Documentation branches** (WP0): read the files; check that every live Navpers menu item has a place, that the
  keep / rename / change / add list is complete, that no password and no record was copied, and that the backup's
  restored database was deleted.
- **Design branches:** open `docs/design/demo.html` from the branch with Playwright (preinstalled:
  `NODE_PATH=$(npm root -g) node script.js`; never install it), sign in, visit the new routes at 1440 and 390 px in
  both themes, check for browser errors and sideways overflow, look at the screenshots, then send the owner the demo
  file (`SendUserFile`).
- **Build branches:** when branches are combined, run the app and every walkthrough on a fresh database yourself, and
  look at the screens:
  - MySQL 8 in Docker: if the daemon is down, `setsid nohup dockerd >/tmp/dockerd.log 2>&1 < /dev/null &`; then
    `docker run -d --name navalpers-db -e MYSQL_ROOT_PASSWORD=rootpw -e MYSQL_DATABASE=<db> -e MYSQL_USER=<user> -e MYSQL_PASSWORD=<pw> -p 3306:3306 mirror.gcr.io/library/mysql:8.0`
    (Docker Hub rate-limits; use the mirror), the names matching `.env.example`.
  - In the worktree: `npm ci`, `.env` from `.env.example` (DB_PASSWORD as the container's, `PDF_CHROMIUM_PATH` from
    `ls /opt/pw-browsers/chromium-*/chrome-linux*/chrome`), `npm run migrate:fresh`, `npm run seed`, `npm start`,
    then the walkthroughs as their headers say. Each prints its time and fails over 5 minutes.
  - When two packages are about to merge close together, merge both branches in a scratch tree and run every
    walkthrough: on CIRERMS one package's seed broke another's checks more than once.
- **The plan branch:** after the owner merges `project-plan`, bring it up to `main` (`git merge --ff-only
  origin/main`) before the next edit, and `grep -c '^<<<<<<<'` before every commit.

## 5. Writing a brief

Each brief is self-contained (the session knows nothing else), kept in `docs/waves/`:

1. What the package is, in one line.
2. **Read first (binding):** `docs/PLAN.md` (sections 3 and 4a and the package's row), `CONVENTIONS.md`, the
   `docs/legacy/` files for the module, the approved demo screens, and what earlier packages left.
3. **Rules (binding):** the branch, from the latest `origin/main`, published at once; the commit author lines; no PR;
   nothing about AI tools, no Co-Authored-By or session-link lines; `choices.js` never; the paths it may and may not
   touch (`docs/design/` only for design packages); no stored procedures; tokens only, both themes, desktop and
   phone; the tab strips unchanged; its migration block and its own personnel-number range for seeds; merge
   `origin/main` before the final push if a shared file moved meanwhile, keeping both sides (`output.css` rebuilt).
4. **Build or design:** the scope, page by page.
5. **Check:** what to run and look at (1440 and 390 px at least, light and dark, no browser errors, the walkthrough
   within 5 minutes).
6. **Finish:** commit, push, write `docs/reports/<package>.md`, then ONE report with `send_message` to the
   administrator session (PLAN section 7), then stop.

Sessions sometimes stop to ask for a go-ahead when messaged: quote the owner's own words and say the owner asked.

## 6. Two administrators (owner, 12/12/2026)

The owner added a second administrator, a session on another account, alongside this one. Sessions on different
accounts cannot message each other, so the two coordinate through the repository and through the owner.

- **The lead administrator** is `session_01G8Rfvj5XUdF2PXhW4DjDNW` (this account). It keeps `docs/PLAN.md`,
  `docs/ADMIN.md` and `docs/OPEN-QUESTIONS.md` on `project-plan`, runs wave 1 (R1a, R1b), and afterwards the
  modules joined by batches: **Appointment, Promotion, Career & Advancement, Exit / Retirement**.
- **The second administrator** (`session_01F3PVVobdMf69hVeeF9GP5o`, the other account) plans and runs **Personal Records, Static Tables, Reports, System
  Administration and Disciplinary Action**, and gives every branch of the lead's a second, independent check when
  the owner asks. It works on its own branch **`plan-second`**, touching only the wave files it creates
  (`docs/waves/wave-2s-*.md` and later), its own rows at the end of `docs/PLAN.md` sections 5 and 8, its report
  notes, and questions under its own heading in `docs/OPEN-QUESTIONS.md`. The lead folds those into the plan's own
  wording when it next edits it. Its sessions report to it, on its account; each also leaves
  `docs/reports/<package>.md`, which is how the lead learns what happened.
- **Before starting a package, each reads `docs/PLAN.md` section 8 on `origin/main`** and the open branches, so two
  sessions never take the same files at once. Two packages that both touch shared files (`nav.js`, the seeds,
  `README.md`, `CONVENTIONS.md`, `docs/design/demo-src.html`) do not run at the same time across the two accounts;
  when they must, the second to finish merges `origin/main` first, keeping both sides (`output.css` and `demo.html`
  rebuilt, never hand-merged).
- **The owner, 12/12/2026:** to spare this account's usage, the second administrator also runs **R1b and every design
  package** (SD1, LD1, SD2, LD2, LD3), the lead's included; the lead checks R1a, then runs the builds of its modules
  (LB1 to LB3) and the finish.
- **The owner, 12/12/2026, later:** the second administrator also runs **LB1 to LB3**, the builds of the lead's
  modules. The lead keeps the plan and the finish (F1 to F3), and answers questions on its decisions (section 9a).
- **Design packages run one at a time across both accounts** (all edit `docs/design/demo-src.html`): SD1, then LD1,
  SD2, LD2 and LD3 as their dependencies allow (`docs/PLAN.md` section 6). Never two design branches open at once.
- Migration blocks: the second's `50` to `59`, the lead's `60` to `69` (after the second's, whose tables they use).
- Each account keeps the one-session-at-a-time rule for itself while its usage limit is at its warning level.
- Service-number ranges for seeds: the lead's packages use `NN/1000` to `NN/1499`, the second's `NN/1500` to
  `NN/1999`, so no two seeds clash. (Existing demo numbers stay as R1a leaves them.)

## 7. Where things stand (12/12/2026)

| Item           | State                                                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| main           | WP0's map and the plan merged (12/12/2026); the owner set the database name to `navpers`. The code still says CIRERMS and ratings until R1a           |
| Next           | R1a (`officers-rename`, lead, running), then R1c (`officer-numbers`, lead: `NN/` and four digits), then R1b (`officers-docs`, second administrator: the demo in officers' words); then the design packages one at a time, all run by the second administrator (SD1, LD1, SD2, LD2, LD3); the builds (SB1 to SB5, LB1 to LB3) and the finish (F1 to F3) |
| Open questions | `docs/OPEN-QUESTIONS.md`                                                                                                                              |
