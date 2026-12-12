'use strict';

/*
 * Career & Advancement (WP12). Screen ids as in public/js/core/nav.js.
 *   career.grading   Appraisal Input: view (the list, an appraisal's record), add (Initiate
 *                       Appraisal), edit (Edit, while the period is open), delete (Cancel Appraisal, with a reason).
 *                       Whoever may view it also sees an officer's appraisals under the record's Promotion tab.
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
    { screen: 'career.grading', label: 'Appraisal Input', actions: ['view', 'add', 'edit', 'delete'] },
    { screen: 'career.report', label: 'Appraisal Report', actions: ['view'] },
  ],
};
