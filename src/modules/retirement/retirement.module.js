'use strict';

module.exports = {
  key: 'retirement',
  label: 'Exit / Retirement',
  basePath: '/api/retirement',
  routes: './retirement.routes',
  order: 210,
  privileges: [
    { screen: 'retirement.process', label: 'List Of Officers Due', actions: ['view', 'edit', 'add', 'delete'] },
    { screen: 'retirement.service', label: 'Print Service Details', actions: ['view'] },
    { screen: 'retirement.forms', label: 'Verification Forms', actions: ['view'] },
    { screen: 'retirement.report', label: 'Discharge Report', actions: ['view'] },
    { screen: 'retirement.upload', label: 'Excel Upload', actions: ['view', 'add'] },
  ],
};
