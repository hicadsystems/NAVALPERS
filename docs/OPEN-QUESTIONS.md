# Open questions

Every question still open on NAVALPERS, in one place, started 02/12/2026. A question the plan has answered is not
kept here: the decisions in `docs/PLAN.md` section 9 are the record. WP0 adds the questions the old code raises.

Until a question is answered the app runs on a stand-in, named under it. Every stand-in number for a due rule is a
setting in the database (the `settings` table, changed on System Administration > Settings), so the real value goes
in later without a code change.

## For the owner

O1 (which switched-off Navpers pages to keep) was answered by the owner on 02/12/2026: `docs/PLAN.md` section 4b.
O2 (a schema-only script of the live officers' database): not available; the owner will request it later, so it is
not asked again. When it comes it is read once in the administrator's container and never kept in the repository.

## For Hicad (through the owner)

### H1. The officers' due rules
- **Asked:** who is due for a new appointment, for promotion (by rank: time in rank, seniority, board)
  and for retirement (age, years of service, by rank).
- **Why:** the rules live in the old system's SQL Server procedures and views, whose bodies are not in the old
  repository. The live schema script, when the owner sends it, would answer them.
- **Meanwhile:** CIRERMS's stand-in numbers, as settings; WP0 records what the C# shows of each rule.

### H2. The old system's database passwords
- **Asked:** the old repository's `hpproject/Web.config` may hold database or mail passwords in plain text. If so,
  they should be changed on the live server.
- **Meanwhile:** never copied; WP0 only notes whether they are there.
