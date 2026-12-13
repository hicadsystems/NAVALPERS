'use strict';

/*
 * Appointment: the appointment cycle (WP7a; LB1 after LD1's design). Screen ids as in public/js/core/nav.js.
 *   appointment.manning    Update Manning Requirement: view (list, print), add, edit, delete
 *   appointment.proposal   List Of Officers Due: view (who is due), add (Create Appointment Batch)
 *   appointment.review     Movement Of Officers: view (rows, Print Movement List, Excel), add (Add Personnel),
 *                       edit (Edit Posting, Not Recommended), delete (Remove, Clear Batch)
 *   appointment.approval   Approval: view, approve (Approve Department)
 *   appointment.close      Close Batch (the box on Movement Of Officers): view, edit (Close Batch with a Signal Code)
 *   appointment.wef        Update New Appointment: view, edit (Set WEF, Set WEF for Department)
 *   appointment.batches    Batch/Signal Content: view (list, a batch's officers, Print Summary, Print Batch Content, Excel)
 *   appointment.history    Appointment History: view (batches and provisional appointments, Print PDF, Export Excel)
 *   appointment.report     Report: view (batches and provisional appointments by WEF, Print Report, Excel)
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
    { screen: 'appointment.close', label: 'Close Batch', actions: ['view', 'edit'] },
    { screen: 'appointment.wef', label: 'Update New Appointment', actions: ['view', 'edit'] },
    { screen: 'appointment.batches', label: 'Batch/Signal Content', actions: ['view'] },
    { screen: 'appointment.history', label: 'Appointment History', actions: ['view'] },
    { screen: 'appointment.report', label: 'Report', actions: ['view'] },
  ],
};
