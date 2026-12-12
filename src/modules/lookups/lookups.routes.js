'use strict';

const express = require('express');
const lookupsService = require('./lookups.service');
const { requireAuth } = require('../../middleware/auth');
const { requireAnyPrivilege } = require('../../middleware/access');
const { asyncHandler } = require('../../shared/errors');

const router = express.Router();

router.use(requireAuth);
// the dropdown lists are read by every officers screen, My Details included
router.use(requireAnyPrivilege([
  ['officers.list', 'view'],
  ['officers.new', 'add'],
  ['officers.edit', 'view'],
  ['officers.upload', 'view'],
  ['officers.documents', 'view'],
  ['officers.confidential', 'view'],
  ['officers.my-details', 'view'],
]));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const data = await lookupsService.getAllLookups({ canConfidential: req.can('officers.confidential', 'view') });
    res.json({ data });
  })
);

router.get(
  '/denominations',
  asyncHandler(async (req, res) => {
    const items = await lookupsService.getDenominations(req.query.religionId);
    res.json({ data: items });
  })
);

router.get(
  '/lgas',
  asyncHandler(async (req, res) => {
    const items = await lookupsService.getLocalGovernments(req.query.stateId);
    res.json({ data: items });
  })
);

module.exports = router;
