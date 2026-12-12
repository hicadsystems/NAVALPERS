'use strict';

/*
 * Personal Records. Screen ids as in public/js/core/nav.js.
 *   officers.list        the Current and Former lists, their exports and search
 *   officers.new         New Officer
 *   officers.edit        the officer's record: view (open, print), add / edit / delete a row on
 *                       its tabs, edit its details and photos, delete the officer
 *   officers.upload      Batch Upload: view (the page, the template), add (commit the workbook)
 *   officers.documents   Documents: view (list, preview, download), add (upload), delete
 *   officers.confidential View Confidential Doc: view (see, list, count, open and download the documents of a
 *                       confidential category, everywhere), add (upload one), delete (SB3, wave 2s decision 12)
 *   officers.my-details  View My Details: the signed-in officer's own record, read-only
 */
module.exports = {
  key: 'officers',
  label: 'Personal Records',
  basePath: '/api/officers',
  routes: './officers.routes',
  privileges: [
    { screen: 'officers.list', label: 'Current Officers List and RTD Officers', actions: ['view'] },
    { screen: 'officers.new', label: 'New Officer', actions: ['add'] },
    { screen: 'officers.edit', label: 'Officer Record', actions: ['view', 'add', 'edit', 'delete'] },
    { screen: 'officers.upload', label: 'Batch Upload', actions: ['view', 'add'] },
    { screen: 'officers.documents', label: 'View Document', actions: ['view', 'add', 'delete'] },
    { screen: 'officers.confidential', label: 'View Confidential Doc', actions: ['view', 'add', 'delete'] },
    { screen: 'officers.my-details', label: 'Update My Details', actions: ['view'] },
  ],
};
