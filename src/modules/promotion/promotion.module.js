'use strict';

/*
 * Promotion (WP8). Screen ids as in public/js/core/nav.js.
 *   promotion.due        List Of Officers Due: view (who is due), add (Create Promotion Batch)
 *   promotion.review     Update of List: view (rows, Promotion Form, Excel), add (Add Personnel),
 *                          edit (Set New Rank, Not Recommended), delete (Remove, Clear Batch)
 *   promotion.approval   Approval: view, approve (Approve Department)
 *   promotion.close      Close: view, edit (Close)
 *   promotion.board      Report For Board: view, edit (Set Date, Set Date for Batch: the new rank applies)
 *   promotion.promoted   Update New Promotions: view (the batches, Batch Summary, a batch's Promotion Report)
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
    { screen: 'promotion.close', label: 'Close', actions: ['view', 'edit'] },
    { screen: 'promotion.board', label: 'Report For Board', actions: ['view', 'edit'] },
    { screen: 'promotion.promoted', label: 'Update New Promotions', actions: ['view'] },
    { screen: 'promotion.upload', label: 'Excel Upload', actions: ['view', 'add'] },
  ],
};
