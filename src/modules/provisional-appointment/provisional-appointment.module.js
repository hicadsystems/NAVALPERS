'use strict';

/*
 * Provisional Appointment (WP11; LB1 after LD1's design). Screen ids as in public/js/core/nav.js.
 *   appointment.provisional   Provisional Appointment: view (the list, Appointment Letter), add (New Provisional Appointment),
 *                               edit (Set Appointed As), delete (Remove, only while scheduled)
 *   appointment.upload     Excel Upload: view (the template), add (check and import a Navpers workbook)
 * The Provisional Appointment Report screen is gone (migration 20261202_600100 takes its privilege out).
 */
module.exports = {
  key: 'provisional-appointment',
  label: 'Appointment', // its screens are Appointment's pages, so Manage Roles lists them in that group
  basePath: '/api/provisional-appointment',
  routes: './provisional-appointment.routes',
  order: 160,
  privileges: [
    { screen: 'appointment.provisional', label: 'Provisional Appointment', actions: ['view', 'add', 'edit', 'delete'] },
    { screen: 'appointment.upload', label: 'Excel Upload', actions: ['view', 'add'] },
  ],
};
