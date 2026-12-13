'use strict';

/*
 * /api/career. Screens and actions as in career.module.js.
 *
 *   GET    /options                         grades, periods, ships, ranks, branches, today        any appraisal screen
 *   GET    /periods?status&page             the periods (25 a page) with the counts               periods view
 *   GET    /periods/:id                     one period and, while open, the current officers without an appraisal   periods view
 *   POST   /periods                         Add Period                                             periods add
 *   PUT    /periods/:id                     Edit Period (while open)                               periods edit
 *   POST   /periods/:id/close               Close Period (final)                                   periods edit
 *   GET    /input?periodId&q&status&page    Appraisal Input: the open period's current officers, appraised or not   grading view
 *   GET    /appraisals?...&page             Appraisal Review (25 a page): q, serviceNumber, periodId, shipId, rankId,
 *                                           characterId, efficiencyId                                review view
 *   GET    /appraisals/:id                  one appraisal with its edits                           grading, review or report view
 *   POST   /appraisals                      Record Appraisal                                       grading add
 *   PUT    /appraisals/:id                  Edit (while the period is open)                        review edit
 *   POST   /appraisals/:id/cancel           Cancel Appraisal { reason } (while the period is open) review delete
 *   GET    /officer/:serviceNumber?periodId  an officer's rank, Appointed As and ship at the time    grading add
 *   GET    /officer/:serviceNumber/appraisals  an officer's appraisals (the record's Promotion tab)   grading view
 *   GET    /report?...&page                 the figures, the counts on each scale and the list: periodId, shipId, rankId,
 *                                           branchId, characterId, efficiencyId                      report view
 *   GET    /report/pdf   /report/excel      Appraisal Report, from the same filters             report view
 */
const express = require('express');
const service = require('./career.service');
const docs = require('./career.documents');
const { requireAuth } = require('../../middleware/auth');
const { requirePrivilege, requireAnyPrivilege } = require('../../middleware/access');
const { asyncHandler } = require('../../shared/errors');

const router = express.Router();
router.use(requireAuth);

const ANY = requireAnyPrivilege([['career.grading', 'view'], ['career.review', 'view'], ['career.report', 'view'], ['career.periods', 'view']]);
const ONE_APPRAISAL = requireAnyPrivilege([['career.grading', 'view'], ['career.review', 'view'], ['career.report', 'view']]);

const id = (v) => Number.parseInt(v, 10) || 0;
const who = (req) => (req.user && (req.user.fullName || req.user.username)) || '';

function send(res, { buffer, fileName, mimeType, attachment = false }) {
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Disposition', `${attachment ? 'attachment' : 'inline'}; filename="${fileName.replace(/"/g, '')}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.send(buffer);
}

router.get('/options', ANY, asyncHandler(async (req, res) => {
  res.json({ data: await service.options() });
}));

// ---- Appraisal Periods ----
router.get('/periods', requirePrivilege('career.periods', 'view'), asyncHandler(async (req, res) => {
  const r = await service.listPeriods(req.query);
  res.json({ data: r.items, summary: r.summary, meta: r.meta });
}));
router.get('/periods/:id', requirePrivilege('career.periods', 'view'), asyncHandler(async (req, res) => {
  res.json({ data: await service.getPeriod(id(req.params.id)) });
}));
router.post('/periods', requirePrivilege('career.periods', 'add'), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await service.createPeriod(req.body || {}, req.actor) });
}));
router.put('/periods/:id', requirePrivilege('career.periods', 'edit'), asyncHandler(async (req, res) => {
  res.json({ data: await service.updatePeriod(id(req.params.id), req.body || {}, req.actor) });
}));
router.post('/periods/:id/close', requirePrivilege('career.periods', 'edit'), asyncHandler(async (req, res) => {
  res.json({ data: await service.closePeriod(id(req.params.id), req.actor) });
}));

// ---- Appraisal Input ----
router.get('/input', requirePrivilege('career.grading', 'view'), asyncHandler(async (req, res) => {
  const r = await service.input(req.query);
  res.json({ data: r.items, period: r.period, summary: r.summary, meta: r.meta });
}));

// ---- Appraisal Review ----
router.get('/appraisals', requirePrivilege('career.review', 'view'), asyncHandler(async (req, res) => {
  const r = await service.listAppraisals(req.query);
  res.json({ data: r.items, summary: r.summary, meta: r.meta });
}));
router.get('/appraisals/:id', ONE_APPRAISAL, asyncHandler(async (req, res) => {
  res.json({ data: await service.getAppraisal(id(req.params.id)) });
}));
router.post('/appraisals', requirePrivilege('career.grading', 'add'), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await service.createAppraisal(req.body || {}, req.actor) });
}));
router.put('/appraisals/:id', requirePrivilege('career.review', 'edit'), asyncHandler(async (req, res) => {
  res.json({ data: await service.updateAppraisal(id(req.params.id), req.body || {}, req.actor) });
}));
router.post('/appraisals/:id/cancel', requirePrivilege('career.review', 'delete'), asyncHandler(async (req, res) => {
  res.json({ data: await service.cancelAppraisal(id(req.params.id), req.body || {}, req.actor) });
}));
router.get('/officer/:serviceNumber', requirePrivilege('career.grading', 'add'), asyncHandler(async (req, res) => {
  res.json({ data: await service.officerDetails(req.params.serviceNumber, req.query) });
}));
router.get('/officer/:serviceNumber/appraisals', requirePrivilege('career.grading', 'view'), asyncHandler(async (req, res) => {
  res.json({ data: await service.officerAppraisals(req.params.serviceNumber) });
}));

// ---- Appraisal Report ----
router.get('/report', requirePrivilege('career.report', 'view'), asyncHandler(async (req, res) => {
  const r = await service.report(req.query);
  res.json({ data: r.items, summary: r.summary, gradeCounts: r.gradeCounts, meta: r.meta });
}));
router.get('/report/pdf', requirePrivilege('career.report', 'view'), asyncHandler(async (req, res) => {
  const r = await service.reportAll(req.query);
  send(res, { buffer: await docs.reportPdf(r, who(req)), fileName: 'Appraisal Report.pdf', mimeType: 'application/pdf' });
}));
router.get('/report/excel', requirePrivilege('career.report', 'view'), asyncHandler(async (req, res) => {
  const r = await service.reportAll(req.query);
  const file = await docs.reportExcel(r, who(req));
  send(res, { ...file, attachment: true });
}));

module.exports = router;
