-- Forgot Password (K2): demo accounts with an e-mail address, so the e-mailed code can be tried.
-- Every address is on the invented domain navalpers.example (nothing is delivered to it). Without a mail
-- server, development writes the message to storage/mail/ instead of sending it.
--   HICO001 and NN/0005 are active; NN/0008 is inactive (a code is never sent to it); the other demo accounts
--   with no address (for example NN/0009) show the same answer as an unknown Service Number.
-- Earlier seeds gave some accounts an address on a real domain: those move to the invented one, so a
-- deployment that has a mail server never sends a demo code to a real mailbox.
UPDATE users SET email = REPLACE(email, '@navy.mil.ng', '@navalpers.example') WHERE email LIKE '%@navy.mil.ng';
UPDATE users SET email = 'hico001@navalpers.example' WHERE username = 'HICO001' AND (email IS NULL OR email = '');
UPDATE users SET email = 'b0539@navalpers.example'   WHERE username = 'NN/0005'   AND (email IS NULL OR email = '');
UPDATE users SET email = 'b0562@navalpers.example'   WHERE username = 'NN/0008'   AND (email IS NULL OR email = '');
