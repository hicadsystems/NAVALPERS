'use strict';

/*
 * /api/promotion. Screens and actions as in promotion.module.js. A user tied to a specialisation (their
 * department) is held to it by the service.
 *
 *   GET    /options                                ranks, branches, specialisations, ranks, the user's department,
 *                                                  the due rule                                   any promotion screen
 *   GET    /due?branchId&specialisationId&rankId&page          who is due (reads only)          due view
 *   GET    /batches/preview?branchId&...           what Create Promotion Batch would do         due add
 *   POST   /batches                                make (or add to) the batch                     due add
 *   GET    /batches?stage=open|board               the open batches (with readiness), or the closed batches waiting
 *                                                  for board dates                                 review, close or board view
 *   GET    /batches/:id   /batches/:id/rows?page&specialisationId&q    review, close, board or promoted view
 *   GET    /batches/:id/board-list.pdf             the Board List                                 review view
 *   GET    /batches/:id/summary.pdf                a batch's Summary Report                       promoted view
 *   GET    /batches/:id/excel                      the batch's workbook                           review or promoted view
 *   GET    /batches/:id/candidates?q&offset&limit  Add Personnel's search: officers who fit the batch  review add
 *   GET    /batches/:id/candidate?serviceNumber    the chosen officer: months, new rank, refusal  review add
 *   POST   /batches/:id/rows                       Add Personnel (reason, remarks)                review add
 *   PUT    /batches/:id/rows/:rowId                Edit Remarks (remarks, reason; the next rank)  review edit
 *   POST   /batches/:id/rows/:rowId/not-recommended                                               review edit
 *   DELETE /batches/:id/rows/:rowId   DELETE /batches/:id/rows (Clear Batch)                      review delete
 *   GET    /approvals   /approvals/:specialisationId/rows?page                                    approval view
 *   GET    /approvals/excel?specialisationId       the open batches' officers by department         approval or close view
 *   POST   /approvals/:specialisationId           Approve Department                             approval approve
 *   POST   /batches/:id/close                      Close Batch (Signal Code, close date)          close edit
 *   POST   /batches/:id/rows/:rowId/board   POST /batches/:id/board (Set Date for Batch)          board edit
 *   GET    /report?branchId&rankId&signal&batch&page   the batches with total and promoted        promoted view
 *   GET    /report/pdf   /report/excel             the Summary Report, the workbook               promoted view
 *   GET    /upload/template                        the workbook to fill in                        upload view
 *   POST   /upload/check   /upload/check.xlsx      every row checked, nothing written; the rows not ready as a workbook
 *   POST   /upload                                 import the ready rows (one transaction)        upload add
 *   GET    /officer/:serviceNumber/scheduled        the rank changes still to come (the record's Promotion tab)
 *                                                  officers.edit view, or the officer's own record
 */
const express = require('express');
const service = require('./promotion.service');
const upload = require('./promotion.upload');
const docs = require('./promotion.documents');
const { requireAuth, requireConfirmed } = require('../../middleware/auth');
const { requirePrivilege, requireAnyPrivilege } = require('../../middleware/access');
const { parseValidatedExcel } = require('../../middleware/upload');
const { asyncHandler } = require('../../shared/errors');

const router = express.Router();
router.use(requireAuth);

const ANY = requireAnyPrivilege([
  ['promotion.due', 'view'], ['promotion.review', 'view'], ['promotion.approval', 'view'], ['promotion.close', 'view'],
  ['promotion.board', 'view'], ['promotion.promoted', 'view'], ['promotion.upload', 'view'],
]);
const BATCH_VIEW = requireAnyPrivilege([['promotion.review', 'view'], ['promotion.close', 'view'], ['promotion.board', 'view'], ['promotion.promoted', 'view']]);
const ownRecord = (req) => req.can('officers.my-details', 'view')
  && !!req.user.serviceNumber
  && String(req.params.serviceNumber || '').trim().toUpperCase() === String(req.user.serviceNumber).toUpperCase();

const id = (v) => Number.parseInt(v, 10) || 0;
const who = (req) => (req.user && (req.user.fullName || req.user.username)) || '';

function send(res, { buffer, fileName, mimeType, attachment = false }) {
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Disposition', `${attachment ? 'attachment' : 'inline'}; filename="${fileName.replace(/"/g, '')}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.send(buffer);
}
const PDF = 'application/pdf';
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

router.get('/options', ANY, asyncHandler(async (req, res) => {
  res.json({ data: await service.options(req.user) });
}));

// ---- List Of Officers Due ----
router.get('/due', requirePrivilege('promotion.due', 'view'), asyncHandler(async (req, res) => {
  const r = await service.listDue(req.query, req.user);
  res.json({ data: r.items, summary: r.summary, meta: r.meta });
}));
router.get('/batches/preview', requirePrivilege('promotion.due', 'add'), asyncHandler(async (req, res) => {
  res.json({ data: await service.previewBatch(req.query, req.user) });
}));
router.post('/batches', requirePrivilege('promotion.due', 'add'), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await service.createBatch(req.body || {}, req.user, req.actor) });
}));

// ---- batches ----
router.get('/batches', requireAnyPrivilege([['promotion.review', 'view'], ['promotion.close', 'view'], ['promotion.board', 'view']]), asyncHandler(async (req, res) => {
  res.json({ data: (await service.listBatches(req.query, req.user)).items });
}));
router.get('/batches/:id', BATCH_VIEW, asyncHandler(async (req, res) => {
  res.json({ data: await service.getBatch(id(req.params.id), req.user) });
}));
router.get('/batches/:id/rows', BATCH_VIEW, asyncHandler(async (req, res) => {
  const r = await service.listRows(id(req.params.id), req.query, req.user);
  res.json({ data: r.items, meta: r.meta });
}));
router.get('/batches/:id/board-list.pdf', requirePrivilege('promotion.review', 'view'), asyncHandler(async (req, res) => {
  const p = await service.batchForPrint(id(req.params.id), req.user);
  send(res, { buffer: await docs.boardListPdf({ ...p, generatedBy: who(req) }), fileName: `Promotion Board List ${p.b.batchNumber}.pdf`, mimeType: PDF });
}));
router.get('/batches/:id/summary.pdf', requirePrivilege('promotion.promoted', 'view'), asyncHandler(async (req, res) => {
  const p = await service.batchForPrint(id(req.params.id), req.user);
  send(res, { buffer: await docs.batchSummaryPdf({ ...p, generatedBy: who(req) }), fileName: `Promotion Summary Report ${p.b.batchNumber}.pdf`, mimeType: PDF });
}));
router.get('/batches/:id/excel', requireAnyPrivilege([['promotion.review', 'view'], ['promotion.promoted', 'view']]), asyncHandler(async (req, res) => {
  const p = await service.batchForPrint(id(req.params.id), req.user);
  send(res, { buffer: await docs.batchWorkbook({ ...p, generatedBy: who(req) }), fileName: `Promotion ${p.b.batchNumber}.xlsx`, mimeType: XLSX, attachment: true });
}));
router.get('/batches/:id/candidates', requirePrivilege('promotion.review', 'add'), asyncHandler(async (req, res) => {
  const r = await service.candidates(id(req.params.id), req.query, req.user);
  res.json({ data: r.items, meta: { offset: r.offset, limit: r.limit, hasMore: r.hasMore } });
}));
router.get('/batches/:id/candidate', requirePrivilege('promotion.review', 'add'), asyncHandler(async (req, res) => {
  res.json({ data: await service.candidate(id(req.params.id), req.query.serviceNumber, req.user) });
}));
router.post('/batches/:id/rows', requirePrivilege('promotion.review', 'add'), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await service.addPersonnel(id(req.params.id), req.body || {}, req.user, req.actor) });
}));
router.put('/batches/:id/rows/:rowId', requirePrivilege('promotion.review', 'edit'), asyncHandler(async (req, res) => {
  res.json({ data: await service.editRemarks(id(req.params.id), id(req.params.rowId), req.body || {}, req.user, req.actor) });
}));
router.post('/batches/:id/rows/:rowId/not-recommended', requirePrivilege('promotion.review', 'edit'), asyncHandler(async (req, res) => {
  res.json({ data: await service.notRecommend(id(req.params.id), id(req.params.rowId), req.body || {}, req.user, req.actor) });
}));
router.delete('/batches/:id/rows/:rowId', requirePrivilege('promotion.review', 'delete'), asyncHandler(async (req, res) => {
  res.json({ data: await service.removeRow(id(req.params.id), id(req.params.rowId), req.user, req.actor) });
}));
router.delete('/batches/:id/rows', requirePrivilege('promotion.review', 'delete'), asyncHandler(async (req, res) => {
  res.json({ data: await service.clearBatch(id(req.params.id), req.user, req.actor) });
}));

// ---- approval ----
router.get('/approvals', requirePrivilege('promotion.approval', 'view'), asyncHandler(async (req, res) => {
  const r = await service.approvals(req.user);
  res.json({ data: r.items, summary: r.summary });
}));
router.get('/approvals/excel', requireAnyPrivilege([['promotion.approval', 'view'], ['promotion.close', 'view']]), asyncHandler(async (req, res) => {
  const p = await service.openRowsForExport(req.query, req.user);
  send(res, { buffer: await docs.departmentsWorkbook({ ...p, generatedBy: who(req) }), fileName: `Promotion ${p.department}.xlsx`, mimeType: XLSX, attachment: true });
}));
router.get('/approvals/:specialisationId/rows', requirePrivilege('promotion.approval', 'view'), asyncHandler(async (req, res) => {
  const r = await service.approvalRows(id(req.params.specialisationId), req.query, req.user);
  res.json({ data: r.items, meta: r.meta });
}));
router.post('/approvals/:specialisationId', requirePrivilege('promotion.approval', 'approve'), asyncHandler(async (req, res) => {
  res.json({ data: await service.approve(id(req.params.specialisationId), req.body || {}, req.user, req.actor) });
}));

// ---- close ----
router.post('/batches/:id/close', requirePrivilege('promotion.close', 'edit'), requireConfirmed, asyncHandler(async (req, res) => {
  res.json({ data: await service.closeBatch(id(req.params.id), req.body || {}, req.user, req.actor) });
}));

// ---- board returns ----
router.post('/batches/:id/rows/:rowId/board', requirePrivilege('promotion.board', 'edit'), asyncHandler(async (req, res) => {
  res.json({ data: await service.setRowBoard(id(req.params.id), id(req.params.rowId), req.body || {}, req.user, req.actor) });
}));
router.post('/batches/:id/board', requirePrivilege('promotion.board', 'edit'), asyncHandler(async (req, res) => {
  res.json({ data: await service.setBatchBoard(id(req.params.id), req.body || {}, req.user, req.actor) });
}));

// ---- report on promoted ranks ----
const filterText = (q) => [q.signal && `Signal Code ${q.signal}`, q.batch && `batch ${q.batch}`].filter(Boolean).join(', ');
router.get('/report', requirePrivilege('promotion.promoted', 'view'), asyncHandler(async (req, res) => {
  const r = await service.report(req.query, req.user);
  res.json({ data: r.items, summary: r.summary, meta: r.meta });
}));
router.get('/report/pdf', requirePrivilege('promotion.promoted', 'view'), asyncHandler(async (req, res) => {
  const p = await service.reportForPrint(req.query, req.user);
  send(res, { buffer: await docs.summaryReportPdf({ ...p, filters: filterText(req.query), generatedBy: who(req) }), fileName: 'Promotion Summary Report.pdf', mimeType: PDF });
}));
router.get('/report/excel', requirePrivilege('promotion.promoted', 'view'), asyncHandler(async (req, res) => {
  const p = await service.reportForPrint(req.query, req.user);
  send(res, { buffer: await docs.reportWorkbook({ ...p, generatedBy: who(req) }), fileName: 'Promoted Ranks.xlsx', mimeType: XLSX, attachment: true });
}));

// ---- upload promoted ranks ----
router.get('/upload/template', requirePrivilege('promotion.upload', 'view'), asyncHandler(async (req, res) => {
  send(res, { buffer: await upload.template(), fileName: 'Promotion Upload Template.xlsx', mimeType: XLSX, attachment: true });
}));
router.post('/upload/check', requirePrivilege('promotion.upload', 'add'), parseValidatedExcel, asyncHandler(async (req, res) => {
  res.json({ data: { fileName: req.file.originalname, ...(await upload.check(req.file.buffer)) } });
}));
router.post('/upload/check.xlsx', requirePrivilege('promotion.upload', 'add'), parseValidatedExcel, asyncHandler(async (req, res) => {
  const r = await upload.check(req.file.buffer);
  send(res, { buffer: await upload.errorsWorkbook(r), fileName: 'Promotion Rows Not Ready.xlsx', mimeType: XLSX, attachment: true });
}));
router.post('/upload', requirePrivilege('promotion.upload', 'add'), parseValidatedExcel, asyncHandler(async (req, res) => {
  res.json({ data: { fileName: req.file.originalname, ...(await upload.importFile(req.file.buffer, req.file.originalname, req.actor)) } });
}));

// ---- the record's Promotion tab ----
router.get('/officer/:serviceNumber/scheduled', requirePrivilege('officers.edit', 'view', { own: ownRecord }), asyncHandler(async (req, res) => {
  res.json({ data: await service.scheduledFor(String(req.params.serviceNumber).trim()) });
}));

module.exports = router;
