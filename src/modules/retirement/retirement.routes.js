'use strict';

const express = require('express');
const service = require('./retirement.service');
const upload = require('./retirement.upload');
const documents = require('./retirement.documents');
const { requireAuth, requireConfirmed } = require('../../middleware/auth');
const { requirePrivilege, requireAnyPrivilege } = require('../../middleware/access');
const { asyncHandler } = require('../../shared/errors');
const { parseValidatedExcel } = require('../../middleware/upload');

const router = express.Router();
router.use(requireAuth);

const ANY = requireAnyPrivilege([
  ['retirement.due', 'view'], ['retirement.process', 'view'], ['retirement.list', 'view'], ['retirement.service', 'view'], ['retirement.forms', 'view'],
  ['retirement.report', 'view'], ['retirement.upload', 'view'],
]);

const send = (res, out, attachment = false) => {
  res.setHeader('Content-Type', out.mimeType);
  res.setHeader('Content-Disposition', `${attachment ? 'attachment' : 'inline'}; filename="${out.fileName.replace(/"/g, '')}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.send(out.buffer);
};
const who = (req) => req.user && (req.user.fullName || req.user.username) || '';

router.get('/options', ANY, asyncHandler(async (req, res) => {
  const data = await service.options();
  data.proposedBy = req.user && (req.user.fullName || req.user.username) || '';
  res.json({ data });
}));

router.get('/due', requirePrivilege('retirement.due', 'view'), asyncHandler(async (req, res) => {
  res.json({ data: await service.due(req.query) });
}));
router.get('/officers/:serviceNumber/candidate', requirePrivilege('retirement.process', 'view'), asyncHandler(async (req, res) => {
  res.json({ data: await service.proposalCandidate(req.params.serviceNumber) });
}));

router.get('/proposals', requirePrivilege('retirement.process', 'view'), asyncHandler(async (req, res) => {
  res.json({ data: await service.proposals(req.query) });
}));
router.get('/proposals/rows', requirePrivilege('retirement.process', 'view'), asyncHandler(async (req, res) => {
  res.json({ data: await service.proposalRows(req.query) });
}));
// a proposal is made from List Of Officers Due (retirement.due add), or by Add Officer's "New proposal" (retirement.process add)
router.post('/proposals', requireAnyPrivilege([['retirement.due', 'add'], ['retirement.process', 'add']]), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await service.createProposal(req.body || {}, req.actor) });
}));
router.get('/proposals/:id', requirePrivilege('retirement.process', 'view'), asyncHandler(async (req, res) => {
  res.json({ data: await service.proposal(Number.parseInt(req.params.id, 10) || 0) });
}));
router.post('/proposals/:id/officers', requirePrivilege('retirement.process', 'add'), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await service.addOfficer(Number.parseInt(req.params.id, 10) || 0, req.body || {}, req.actor) });
}));
router.put('/proposals/:id/officers/:serviceNumber', requirePrivilege('retirement.process', 'edit'), requireConfirmed, asyncHandler(async (req, res) => {
  res.json({ data: await service.processRow(Number.parseInt(req.params.id, 10) || 0, req.params.serviceNumber, req.body || {}, req.actor) });
}));
router.post('/proposals/:id/officers/:serviceNumber/reengage', requirePrivilege('retirement.process', 'edit'), asyncHandler(async (req, res) => {
  res.json({ data: await service.reengage(Number.parseInt(req.params.id, 10) || 0, req.params.serviceNumber, req.body || {}, req.actor) });
}));
router.delete('/proposals/:id/officers/:serviceNumber', requirePrivilege('retirement.process', 'delete'), asyncHandler(async (req, res) => {
  res.json({ data: await service.removeRow(Number.parseInt(req.params.id, 10) || 0, req.params.serviceNumber, req.actor) });
}));

// Retirement List: every processed officer, and its Excel export
router.get('/list', requirePrivilege('retirement.list', 'view'), asyncHandler(async (req, res) => {
  res.json({ data: await service.list(req.query) });
}));
router.get('/list/excel', requirePrivilege('retirement.list', 'view'), asyncHandler(async (req, res) => {
  send(res, await documents.listExcel(await service.list(req.query, { all: true }), who(req)), true);
}));

// the record's header: Leaves dd/mm/yyyy and Re-engaged to dd/mm/yyyy (the officer's own record too)
const ownRecord = (req) => req.can('officers.my-details', 'view')
  && !!req.user.serviceNumber
  && String(req.params.serviceNumber || '').trim().toUpperCase() === String(req.user.serviceNumber).toUpperCase();
router.get('/officer/:serviceNumber/status', requirePrivilege('officers.edit', 'view', { own: ownRecord }), asyncHandler(async (req, res) => {
  res.json({ data: await service.recordStatus(req.params.serviceNumber) });
}));

router.get('/service-details/:serviceNumber', requirePrivilege('retirement.service', 'view'), asyncHandler(async (req, res) => {
  res.json({ data: await service.serviceDetails(req.params.serviceNumber) });
}));
router.get('/service-details/:serviceNumber/pdf', requirePrivilege('retirement.service', 'view'), asyncHandler(async (req, res) => {
  send(res, await documents.servicePdf(await service.serviceDetails(req.params.serviceNumber), who(req)), false);
}));

router.get('/service-details/:serviceNumber/profile/pdf', requirePrivilege('retirement.service', 'view'), asyncHandler(async (req, res) => {
  send(res, await documents.profilePdf(await service.serviceDetails(req.params.serviceNumber), who(req)), false);
}));

router.get('/verification/:serviceNumber', requirePrivilege('retirement.forms', 'view'), asyncHandler(async (req, res) => {
  res.json({ data: await service.verification(req.params.serviceNumber) });
}));
router.get('/verification/:serviceNumber/:kind/pdf', requirePrivilege('retirement.forms', 'view'), asyncHandler(async (req, res) => {
  send(res, await documents.verificationPdf(req.params.kind, await service.verification(req.params.serviceNumber), who(req)), false);
}));

router.get('/report', requirePrivilege('retirement.report', 'view'), asyncHandler(async (req, res) => {
  res.json({ data: await service.report(req.query) });
}));
router.get('/report/pdf', requirePrivilege('retirement.report', 'view'), asyncHandler(async (req, res) => {
  const r = await service.report(req.query, { all: true });
  send(res, await documents.reportPdf(r, req.query, who(req)), false);
}));
router.get('/report/excel', requirePrivilege('retirement.report', 'view'), asyncHandler(async (req, res) => {
  const r = await service.report(req.query, { all: true });
  send(res, await documents.reportExcel(r, who(req)), true);
}));

router.get('/upload/template', requirePrivilege('retirement.upload', 'view'), asyncHandler(async (_req, res) => {
  send(res, await upload.template(), true);
}));
router.post('/upload/check', requirePrivilege('retirement.upload', 'view'), parseValidatedExcel, asyncHandler(async (req, res) => {
  res.json({ data: await upload.check(req.file.buffer) });
}));
router.post('/upload/import', requirePrivilege('retirement.upload', 'add'), requireConfirmed, parseValidatedExcel, asyncHandler(async (req, res) => {
  res.json({ data: await upload.importFile(req.file.buffer, req.file.originalname, req.actor) });
}));

module.exports = router;
