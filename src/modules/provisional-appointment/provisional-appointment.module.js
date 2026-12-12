'use strict';

/*
 * Provisional Appointment (WP11). Screen ids as in public/js/core/nav.js.
 *   appointment.provisional   Provisional Appointment: view (the appointments not yet printed, Appointment Letter),
 *                               add (Appoint Officer), delete (Remove, before printing)
 *   appointment.provisional-report     Provisional Appointment Report: view (the posting types, their appointments, Preview Appointment Form,
 *                               Printed Forms, Reprint Form), edit (Print and Mark Printed: writes the postings)
 *   appointment.upload     Excel Upload: view (the template), add (check and import a workbook)
 */
module.exports = {
  key: 'provisional-appointment',
  label: 'Appointment', // its screens are Appointment's pages, so Manage Roles lists them in that group
  basePath: '/api/provisional-appointment',
  routes: './provisional-appointment.routes',
  order: 160,
  privileges: [
    { screen: 'appointment.provisional', label: 'Provisional Appointment', actions: ['view', 'add', 'delete'] },
    { screen: 'appointment.provisional-report', label: 'Provisional Appointment Report', actions: ['view', 'edit'] },
    { screen: 'appointment.upload', label: 'Excel Upload', actions: ['view', 'add'] },
  ],
};
