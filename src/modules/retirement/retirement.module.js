'use strict';

module.exports = {
  key: 'retirement',
  label: 'Exit / Retirement',
  basePath: '/api/retirement',
  routes: './retirement.routes',
  order: 210,
  // the menu of PLAN 9a decision 21, in its order (LB3): retirement.due and retirement.list are LD3's new screens
  privileges: [
    { screen: 'retirement.due', label: 'List Of Officers Due', actions: ['view', 'add'] },
    { screen: 'retirement.process', label: 'Data Processing', actions: ['view', 'edit', 'add', 'delete'] },
    { screen: 'retirement.list', label: 'Retirement List', actions: ['view'] },
    { screen: 'retirement.report', label: 'Retirement Report', actions: ['view'] },
    { screen: 'retirement.upload', label: 'Excel Upload', actions: ['view', 'add'] },
    { screen: 'retirement.service', label: 'Print Service Details', actions: ['view'] },
    { screen: 'retirement.forms', label: 'Verification Forms', actions: ['view'] },
  ],
};
