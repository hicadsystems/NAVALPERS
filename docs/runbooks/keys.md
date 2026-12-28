# Keys and Sign-In Lockouts

Two-step sign-in (S2) adds two keys to a live server, and one command for when nobody can sign in. Both keys are
secrets: they live only on the server, never in the repository, a message, a ticket or a log. NAVPERS never prints
either; its messages name the version and where a key comes from, never its value.

| Key | What it protects | Where it lives |
|---|---|---|
| The secrets key | Each account's authenticator key, encrypted in `users.two_step_key` (AES-256-GCM) | `SECRETS_KEY_FILE`, or `SECRETS_KEY_<n>` variables |
| `BACKUP_KEY` | The encrypted backups ([Backup and restore](backup-and-restore.md)) | The server's `.env` (or its environment), and a safe copy away from the server |

Keep them apart: a stolen backup must not carry what opens the authenticator keys. NAVPERS refuses a `BACKUP_KEY`
that is one of the secrets keys.

## The secrets key

Without it the server refuses to start with `NODE_ENV=production`, and says why. Development
(`NODE_ENV=development`) with neither set makes its own key file, `storage/keys/secrets-key.json` (ignored by git), at
first use.

### Make the key file (once, when going live)

On the server, as the user that runs NAVPERS, outside the application folder and outside anything that is backed up
with the database:

```bash
mkdir -p /etc/navpers && chmod 700 /etc/navpers
node -e "const c=require('crypto');console.log(JSON.stringify({current:1,keys:{1:c.randomBytes(32).toString('hex')}},null,2))" > /etc/navpers/secrets-key.json
chmod 600 /etc/navpers/secrets-key.json
```

Then in `.env`: `SECRETS_KEY_FILE=/etc/navpers/secrets-key.json`. Restart NAVPERS. Do not print the file, paste it
anywhere or copy it to another machine except into the safe copy below.

Instead of a file, a host that only takes variables can set `SECRETS_KEY_1=<64 hexadecimal characters>` and
`SECRETS_KEY_CURRENT=1`.

**Keep a safe copy** of the key file (or the variables) where the organisation keeps its other secrets, apart from
the backups. Without it, nobody's two-step sign-in can be read: see *If the key is lost*.

### Change the key (a new version)

New authenticator keys are encrypted with the `current` version; every stored key names the version it was
encrypted with, so older versions must stay in the file until no account uses them.

1. Add a new version to the file and make it current, for example `{"current": 2, "keys": {"1": "...", "2": "<new>"}}`
   (the new value from `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`, typed straight into
   the file). Restart NAVPERS.
2. Accounts that set up two-step sign-in or move to a new phone from now on use version 2. The others keep version 1
   and keep working.
3. Remove version 1 only when no stored key starts with `1.`:
   `SELECT COUNT(*) FROM users WHERE two_step_key LIKE '1.%';` is 0.

### If the key is lost

The stored authenticator keys cannot be read without it, so every account with two-step sign-in is stuck at the code
step. Nothing else is lost.

1. Make a new key file as above and restart NAVPERS.
2. For each account, reset its two-step sign-in: an administrator who can still sign in uses **Reset Two-Step** on
   Manage Users; for the administrators themselves, from the server:
   `npm run admin:unlock -- --username <name> --reset-two-step`.
3. Each person sets two-step sign-in up again at their next sign-in, with new recovery codes.

## Locked out: `npm run admin:unlock`

An account locks after the wrong tries in a row set in **Settings, Sign-In Security** (5 by default), for the minutes
set there (15 by default). An administrator unlocks it on Manage Users (**Unlock**). When no administrator can, run on
the server, in the application folder:

```bash
npm run admin:unlock -- --username HICO001
```

It clears the wrong tries and the lock, and the Audit Trail shows **UNLOCK** by **SYSTEM**. Without `--username` it
asks for the name. It never reads or prints a password, a key or a code.

When an administrator has lost both the phone and the recovery codes and no other administrator can use
**Reset Two-Step**, add `--reset-two-step`: their two-step sign-in is turned off, their recovery codes stop working and
their sessions end; they set it up again at their next sign-in (**TWO-STEP** by **SYSTEM** in the Audit Trail).

Many locks at once from many addresses can be an attack on the passwords: look at **Audit Trail**, Action
**SIGN IN FAILED** and **LOCKOUT**, before unlocking everyone.
