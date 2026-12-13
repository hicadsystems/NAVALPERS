-- UP
-- Appointment (LB1, PLAN 9a decision 9): Provisional Appointment Report is no longer a page. A provisional appointment moves
-- on its WEF without a printed form, and the Appointment Letter prints from Provisional Appointment, so the page's
-- privilege (and every role's grant of it) goes. The printed forms of the old page stay in provisional_appointment_forms.
DELETE FROM privileges WHERE screen = 'appointment.provisional-report';

-- DOWN
-- Nothing to restore: the privilege comes back only if a module declares it again (the catalogue sync writes it).
SELECT 1;
