'use strict';

/*
 * Promotion (WP8; LB2 after LD2's design). Screen ids as in public/js/core/nav.js.
 *   promotion.due        List Of Officers Due: view (who is due), add (Create Promotion Batch)
 *   promotion.review     Update of List: view (rows, Print Board List, Excel), add (Add Personnel),
 *                          edit (Edit Remarks, Not Recommended), delete (Remove, Clear Batch)
 *   promotion.approval   Approval: view, approve (Approve Department)
 *   promotion.close      Close Promotion Batch (the box on Update of List): view, edit (Close Batch with a Signal Code)
 *   promotion.board      Report For Board: view, edit (Set Date, Set Date for Batch: the new rank applies)
 *   promotion.promoted   Update New Promotions: view (the batches, Print Summary Report, Export Excel)
 *   promotion.upload     Excel Upload: view (the template), add (check and import a workbook)
 */
module.exports = {
  key: 'promotion',
  label: 'Promotion',
  basePath: '/api/promotion',
  routes: './promotion.routes',
  order: 170,
  privileges: [
    { screen: 'promotion.due', label: 'List Of Officers Due', actions: ['view', 'add'] },
    { screen: 'promotion.review', label: 'Update of List', actions: ['view', 'add', 'edit', 'delete'] },
    { screen: 'promotion.approval', label: 'Approval', actions: ['view', 'approve'] },
    { screen: 'promotion.close', label: 'Close Promotion Batch', actions: ['view', 'edit'] },
    { screen: 'promotion.board', label: 'Report For Board', actions: ['view', 'edit'] },
    { screen: 'promotion.promoted', label: 'Update New Promotions', actions: ['view'] },
    { screen: 'promotion.upload', label: 'Excel Upload', actions: ['view', 'add'] },
  ],
};
