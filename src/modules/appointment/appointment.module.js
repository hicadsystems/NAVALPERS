'use strict';

/*
 * Appointment: the appointment cycle (WP7a). Screen ids as in public/js/core/nav.js.
 *   appointment.manning    Update Manning Requirement: view (list, print), add, edit, delete
 *   appointment.proposal   List Of Officers Due: view (who is due), add (Create Appointment Batch)
 *   appointment.review     Movement Of Officers: view (rows, Appointment Form, Excel), add (Add Personnel),
 *                       edit (Edit Posting, Not Recommended), delete (Remove, Clear Appointment)
 *   appointment.approval   Approval: view, approve (Approve Department)
 *   appointment.close      Close Appointment: view, edit (Close)
 *   appointment.wef        Update New Appointment: view, edit (Set WEF, Set WEF for Department)
 *   appointment.batches    Batch/Signal Content: view (list, a batch's officers, Print Summary, Print Appointment Report, Excel)
 *   appointment.history    Appointment History: view (every appointment or an officer's, Print PDF, Export Excel)
 *   appointment.report     Appointment Report: view (every posting that has reported, Print Report, Excel)
 */
module.exports = {
  key: 'appointment',
  label: 'Appointment',
  basePath: '/api/appointment',
  routes: './appointment.routes',
  order: 150,
  privileges: [
    { screen: 'appointment.manning', label: 'Update Manning Requirement', actions: ['view', 'add', 'edit', 'delete'] },
    { screen: 'appointment.proposal', label: 'List Of Officers Due', actions: ['view', 'add'] },
    { screen: 'appointment.review', label: 'Movement Of Officers', actions: ['view', 'add', 'edit', 'delete'] },
    { screen: 'appointment.approval', label: 'Approval', actions: ['view', 'approve'] },
    { screen: 'appointment.close', label: 'Close', actions: ['view', 'edit'] },
    { screen: 'appointment.wef', label: 'Update New Appointment', actions: ['view', 'edit'] },
    { screen: 'appointment.batches', label: 'Batch/Signal Content', actions: ['view'] },
    { screen: 'appointment.history', label: 'Appointment History', actions: ['view'] },
    { screen: 'appointment.report', label: 'Report', actions: ['view'] },
  ],
};
