'use strict';

/*
 * Reports (WP9, SB4): seven read-only pages. Screen ids as in public/js/core/nav.js; each needs view only.
 *   reports.ship-history        Ship History Report: a ship and a period, the officers posted to it (workbook)
 *   reports.all-personnel       All Personnel: the Officers Report with its filters (screen, PDF, workbook)
 *   reports.disposition         Disposition Report: where the current officers serve, by ship and rank; or one specialisation by name
 *   reports.ten-appointments    Ten Appointments Report: each current officer's latest ten appointments, by branch (SB4)
 *   reports.nominal-roll        Nominal Roll: the officers serving on a ship or unit, or on every ship of a command
 *   reports.manning-state       Manning State: every ship's manning requirement against who is aboard
 *   reports.retirement-forecast Retirement Forecast: who becomes due for retirement in the next 6, 12 or 24 months
 */
module.exports = {
  key: 'reports',
  label: 'Report',
  basePath: '/api/reports',
  routes: './reports.routes',
  order: 160,
  privileges: [
    { screen: 'reports.ship-history', label: 'Ship History Report', actions: ['view'] },
    { screen: 'reports.all-personnel', label: 'All Personnel', actions: ['view'] },
    { screen: 'reports.disposition', label: 'Disposition Report', actions: ['view'] },
    { screen: 'reports.ten-appointments', label: 'Ten Appointments Report', actions: ['view'] },
    { screen: 'reports.nominal-roll', label: 'Nominal Roll', actions: ['view'] },
    { screen: 'reports.manning-state', label: 'Manning State', actions: ['view'] },
    { screen: 'reports.retirement-forecast', label: 'Retirement Forecast', actions: ['view'] },
  ],
};
