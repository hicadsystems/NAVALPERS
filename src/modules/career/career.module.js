'use strict';

/*
 * Career & Advancement (WP12; LB2 after LD2's design). Screen ids as in public/js/core/nav.js.
 *   career.grading   Appraisal Input: view (the open period's officers, an appraisal's record), add (Record Appraisal).
 *                       Whoever may view it also sees an officer's appraisals under the record's Promotion tab.
 *   career.review    Appraisal Review: view (every appraisal), edit (Edit, while the period is open), delete (Cancel
 *                       Appraisal, with a reason)
 *   career.report    Appraisal Report: view (the filters, the grade counts, the list, Print PDF, Export Excel)
 *   career.periods   Appraisal Periods: view, add (Add Period), edit (Edit Period, Close Period)
 */
module.exports = {
  key: 'career',
  label: 'Career & Advancement',
  basePath: '/api/career',
  routes: './career.routes',
  order: 170,
  privileges: [
    { screen: 'career.periods', label: 'Appraisal Period Setup', actions: ['view', 'add', 'edit'] },
    { screen: 'career.grading', label: 'Appraisal Input', actions: ['view', 'add'] },
    { screen: 'career.review', label: 'Appraisal Review', actions: ['view', 'edit', 'delete'] },
    { screen: 'career.report', label: 'Appraisal Report', actions: ['view'] },
  ],
};
