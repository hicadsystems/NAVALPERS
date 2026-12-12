'use strict';

const lookupsRepo = require('./lookups.repo');
const { badRequest } = require('../../shared/errors');

/**
 * Every dropdown list. A confidential document category is left out unless the person may see confidential
 * documents (`canConfidential`: View Confidential Doc's view), so nothing tells the others that it exists (SB3).
 */
async function getAllLookups({ canConfidential = false } = {}) {
  const bundle = await lookupsRepo.fetchAllLookups();
  bundle.documentCategories = (bundle.documentCategories || [])
    .filter((c) => canConfidential || !Number(c.confidential))
    .map((c) => ({ id: c.id, code: c.code, name: c.name, confidential: !!Number(c.confidential) }));
  return bundle;
}

async function getDenominations(religionIdRaw) {
  if (!religionIdRaw) {
    return lookupsRepo.fetchReligionDenominations(null);
  }
  const religionId = Number.parseInt(religionIdRaw, 10);
  if (!Number.isFinite(religionId) || religionId <= 0) {
    throw badRequest('religionId must be a positive integer.');
  }
  return lookupsRepo.fetchReligionDenominations(religionId);
}

async function getLocalGovernments(stateIdRaw) {
  if (!stateIdRaw) {
    return lookupsRepo.fetchLocalGovernments(null);
  }
  const stateId = Number.parseInt(stateIdRaw, 10);
  if (!Number.isFinite(stateId) || stateId <= 0) {
    throw badRequest('stateId must be a positive integer.');
  }
  return lookupsRepo.fetchLocalGovernments(stateId);
}

module.exports = {
  getAllLookups,
  getDenominations,
  getLocalGovernments,
};
