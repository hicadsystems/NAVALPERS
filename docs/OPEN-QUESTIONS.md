# Open questions

Every question still open on NAVALPERS, in one place, started 02/12/2026. A question the plan has answered is not
kept here: the decisions in `docs/PLAN.md` section 9 are the record. WP0 adds the questions the old code raises.

Until a question is answered the app runs on a stand-in, named under it. Every stand-in number for a due rule is a
setting in the database (the `settings` table, changed on System Administration > Settings), so the real value goes
in later without a code change.

## For the owner

### O1. Which switched-off Navpers pages does NAVALPERS keep?
- **Asked:** Navpers has these menu items switched off (commented out), while CIRERMS has them built: Update Manning
  Requirement; Special Drafting as its own menu; Personnel Numbers (Proposed Number Input); Appraisal Report;
  Appraisal Period Setup; Training's Propose Training, Training Review, Update Training History and Reports; Print
  Service Details; Verification Forms. Keep each as CIRERMS built it (renamed), or drop it?
- **Why:** on CIRERMS, switched-off items were out of scope. Here they are already built and working, so dropping
  them is work too.
- **When:** asked after WP0, with what the map says each one did in Navpers.
- **Meanwhile:** they stay, renamed by R1.

### O2. A schema-only script of the live officers' database
- **Asked:** a script of the live database's structure (tables, columns, views, procedures; no records), as sent for
  CIRERMS on 27/11/2026.
- **Why:** on CIRERMS it settled the real due rules (draft, advancement, training, discharge), the upload layouts and
  which exit types keep a person current. The old repository holds none of the procedure and view bodies.
- **Answer so far (owner, 02/12/2026):** not available; to be requested later. Read once in the administrator's
  container and never kept in the repository when it comes.
- **Meanwhile:** H1.

## For Hicad (through the owner)

### H1. The officers' due rules
- **Asked:** who is due for a new appointment, for promotion (by rank: time in rank, seniority, board), for training
  and for retirement (age, years of service, by rank).
- **Why:** the rules live in the old system's SQL Server procedures and views, whose bodies are not in the old
  repository. O2's script would answer them.
- **Meanwhile:** CIRERMS's stand-in numbers, as settings; WP0 records what the C# shows of each rule.

### H2. The old system's database passwords
- **Asked:** the old repository's `hpproject/Web.config` may hold database or mail passwords in plain text. If so,
  they should be changed on the live server.
- **Meanwhile:** never copied; WP0 only notes whether they are there.
