'use strict';

/*
 * /api/appointment. Screens and actions as in appointment.module.js. A user tied to a specialisation (their
 * department) is held to it by the service.
 *
 *   GET    /options                                ships, ranks, branches, specialisations, ranks, requests,
 *                                                  the user's department, the due rule      any appointment screen
 *   GET    /manning?shipId&rankId&specialisationId&page       manning list                manning view
 *   POST   /manning  PUT /manning/:id  DELETE /manning/:id    add, edit, delete            manning add / edit / delete
 *   GET    /manning/pdf?shipId                     Manning Requirement Report                manning view
 *   GET    /due?branchId&specialisationId&rankId&page          who is due (reads only)     proposal view
 *   GET    /batches/preview?branchId&...           what Create Appointment Batch would do          proposal add
 *   POST   /batches                                make (or add to) the batch               proposal add
 *   GET    /batches?stage=open|wef                 the open batches (with readiness), or the batches waiting for a WEF
 *                                                                                           review, close or wef view
 *   GET    /batches/:id   /batches/:id/rows?page&specialisationId&q                          review, close or wef view
 *   GET    /batches/:id/pdf   /batches/:id/excel   the Movement List, the workbook                 review view
 *   POST   /batches/:id/rows                       Add Personnel                            review add
 *   PUT    /batches/:id/rows/:rowId                Edit Posting                             review edit
 *   POST   /batches/:id/rows/:rowId/not-recommended                                         review edit
 *   DELETE /batches/:id/rows/:rowId   DELETE /batches/:id/rows (Clear Appointment)                review delete
 *   GET    /approvals   /approvals/:specialisationId/rows?page                              approval view
 *   GET    /approvals/excel?specialisationId       the open batches' officers by department  approval or close view
 *   POST   /approvals/:specialisationId           Approve Department                       approval approve
 *   POST   /batches/:id/close                      Close Batch (Movement Of Officers)       close edit
 *   POST   /batches/:id/rows/:rowId/wef   POST /batches/:id/wef (Set WEF for Department)    wef edit
 *   GET    /report/batches?branchId&rankId&signal&batchNo&page   Batch/Signal Content list (Signal Code and
 *                                                  batch number or code match exactly)      batches view
 *   GET    /report/batches/pdf  /report/batches/excel   (same filters)  Print Summary, workbook   batches view
 *   GET    /report/batches/:id   /report/batches/:id/rows?serviceNumber&name&page                batches view
 *   GET    /report/batches/:id/pdf   /report/batches/:id/excel    Print Batch Content, workbook   batches view
 *   GET    /report/history?serviceNumber&page      Appointment History: every appointment (batches and provisional),
 *                                                  newest first, 25 a page;
 *                                                  a number narrows it to that officer                 history view
 *   GET    /report/history/pdf  /report/history/excel   (same number)  Print PDF, workbook; for everyone
 *                                                  the PDF holds 2,000 appointments at most (422 above)      history view
 *   GET    /report/postings?signal&from&to&page    Report: batches and provisional appointments by WEF  report view
 *   GET    /report/postings/pdf  /report/postings/excel   (same filters)                         report view
 *   GET    /officer/:serviceNumber/scheduled        the moves still to come (the record's Appointment tab)
 *                                                  officers.edit view, or the officer's own record
 */
const express = require('express');
const service = require('./appointment.service');
const docs = require('./appointment.documents');
const reports = require('./reports.service');
const reportDocs = require('./reports.documents');
const { requireAuth, requireConfirmed } = require('../../middleware/auth');
const { requirePrivilege, requireAnyPrivilege } = require('../../middleware/access');
const { asyncHandler } = require('../../shared/errors');
const { fileSafe } = require('../../shared/file-name');

const router = express.Router();
router.use(requireAuth);

const ANY = requireAnyPrivilege([
  ['appointment.manning', 'view'], ['appointment.proposal', 'view'], ['appointment.review', 'view'],
  ['appointment.approval', 'view'], ['appointment.close', 'view'], ['appointment.wef', 'view'],
  ['appointment.batches', 'view'], ['appointment.history', 'view'], ['appointment.report', 'view'],
]);
const BATCH_VIEW = requireAnyPrivilege([['appointment.review', 'view'], ['appointment.close', 'view'], ['appointment.wef', 'view']]);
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

// ---- manning ----
router.get('/manning', requirePrivilege('appointment.manning', 'view'), asyncHandler(async (req, res) => {
  const r = await service.listManning(req.query);
  res.json({ data: r.items, summary: r.summary, meta: r.meta });
}));
router.get('/manning/pdf', requirePrivilege('appointment.manning', 'view'), asyncHandler(async (req, res) => {
  const p = await service.manningForPrint(req.query);
  send(res, { buffer: await docs.manningPdf({ ...p, generatedBy: who(req) }), fileName: 'Manning Requirement.pdf', mimeType: PDF });
}));
router.post('/manning', requirePrivilege('appointment.manning', 'add'), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await service.addManning(req.body || {}, req.actor) });
}));
router.put('/manning/:id', requirePrivilege('appointment.manning', 'edit'), asyncHandler(async (req, res) => {
  res.json({ data: await service.editManning(id(req.params.id), req.body || {}, req.actor) });
}));
router.delete('/manning/:id', requirePrivilege('appointment.manning', 'delete'), asyncHandler(async (req, res) => {
  res.json({ data: await service.deleteManning(id(req.params.id), req.actor) });
}));

// ---- proposal ----
router.get('/due', requirePrivilege('appointment.proposal', 'view'), asyncHandler(async (req, res) => {
  const r = await service.listDue(req.query, req.user);
  res.json({ data: r.items, summary: r.summary, meta: r.meta });
}));
router.get('/batches/preview', requirePrivilege('appointment.proposal', 'add'), asyncHandler(async (req, res) => {
  res.json({ data: await service.previewBatch(req.query, req.user) });
}));
router.post('/batches', requirePrivilege('appointment.proposal', 'add'), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await service.createBatch(req.body || {}, req.user, req.actor) });
}));

// ---- batches ----
router.get('/batches', BATCH_VIEW, asyncHandler(async (req, res) => {
  res.json({ data: (await service.listBatches(req.query, req.user)).items });
}));
router.get('/batches/:id', BATCH_VIEW, asyncHandler(async (req, res) => {
  res.json({ data: await service.getBatch(id(req.params.id), req.user) });
}));
router.get('/batches/:id/rows', BATCH_VIEW, asyncHandler(async (req, res) => {
  const r = await service.listRows(id(req.params.id), req.query, req.user);
  res.json({ data: r.items, meta: r.meta });
}));
router.get('/batches/:id/pdf', requirePrivilege('appointment.review', 'view'), asyncHandler(async (req, res) => {
  const p = await service.batchForPrint(id(req.params.id), req.user);
  send(res, { buffer: await docs.movementListPdf({ ...p, generatedBy: who(req) }), fileName: `Movement List ${fileSafe(p.b.batchNumber)}.pdf`, mimeType: PDF });
}));
router.get('/batches/:id/excel', requirePrivilege('appointment.review', 'view'), asyncHandler(async (req, res) => {
  const p = await service.batchForPrint(id(req.params.id), req.user);
  send(res, { buffer: await docs.batchWorkbook({ ...p, generatedBy: who(req) }), fileName: `Appointment ${p.b.batchNumber}.xlsx`, mimeType: XLSX, attachment: true });
}));
router.post('/batches/:id/rows', requirePrivilege('appointment.review', 'add'), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await service.addPersonnel(id(req.params.id), req.body || {}, req.user, req.actor) });
}));
router.put('/batches/:id/rows/:rowId', requirePrivilege('appointment.review', 'edit'), asyncHandler(async (req, res) => {
  res.json({ data: await service.editPosting(id(req.params.id), id(req.params.rowId), req.body || {}, req.user, req.actor) });
}));
router.post('/batches/:id/rows/:rowId/not-recommended', requirePrivilege('appointment.review', 'edit'), asyncHandler(async (req, res) => {
  res.json({ data: await service.notRecommend(id(req.params.id), id(req.params.rowId), req.body || {}, req.user, req.actor) });
}));
router.delete('/batches/:id/rows/:rowId', requirePrivilege('appointment.review', 'delete'), asyncHandler(async (req, res) => {
  res.json({ data: await service.removeRow(id(req.params.id), id(req.params.rowId), req.user, req.actor) });
}));
router.delete('/batches/:id/rows', requirePrivilege('appointment.review', 'delete'), asyncHandler(async (req, res) => {
  res.json({ data: await service.clearBatch(id(req.params.id), req.user, req.actor) });
}));

// ---- approval ----
router.get('/approvals', requirePrivilege('appointment.approval', 'view'), asyncHandler(async (req, res) => {
  const r = await service.approvals(req.user);
  res.json({ data: r.items, summary: r.summary });
}));
router.get('/approvals/excel', requireAnyPrivilege([['appointment.approval', 'view'], ['appointment.close', 'view']]), asyncHandler(async (req, res) => {
  const p = await service.openRowsForExport(req.query, req.user);
  send(res, { buffer: await docs.departmentsWorkbook({ ...p, generatedBy: who(req) }), fileName: `Appointment ${p.department}.xlsx`, mimeType: XLSX, attachment: true });
}));
router.get('/approvals/:specialisationId/rows', requirePrivilege('appointment.approval', 'view'), asyncHandler(async (req, res) => {
  const r = await service.approvalRows(id(req.params.specialisationId), req.query, req.user);
  res.json({ data: r.items, meta: r.meta });
}));
router.post('/approvals/:specialisationId', requirePrivilege('appointment.approval', 'approve'), asyncHandler(async (req, res) => {
  res.json({ data: await service.approve(id(req.params.specialisationId), req.body || {}, req.user, req.actor) });
}));

// ---- close ----
router.post('/batches/:id/close', requirePrivilege('appointment.close', 'edit'), requireConfirmed, asyncHandler(async (req, res) => {
  res.json({ data: await service.closeBatch(id(req.params.id), req.body || {}, req.user, req.actor) });
}));

// ---- WEF ----
router.post('/batches/:id/rows/:rowId/wef', requirePrivilege('appointment.wef', 'edit'), asyncHandler(async (req, res) => {
  res.json({ data: await service.setRowWef(id(req.params.id), id(req.params.rowId), req.body || {}, req.user, req.actor) });
}));
router.post('/batches/:id/wef', requirePrivilege('appointment.wef', 'edit'), asyncHandler(async (req, res) => {
  res.json({ data: await service.setDepartmentWef(id(req.params.id), req.body || {}, req.user, req.actor) });
}));

// ---- the reports (WP7b): reads only ----
router.get('/report/batches', requirePrivilege('appointment.batches', 'view'), asyncHandler(async (req, res) => {
  const r = await reports.listBatches(req.query, req.user);
  res.json({ data: r.items, summary: r.summary, meta: r.meta });
}));
router.get('/report/batches/pdf', requirePrivilege('appointment.batches', 'view'), asyncHandler(async (req, res) => {
  const p = await reports.batchesForPrint(req.query, req.user);
  send(res, { buffer: await reportDocs.summaryPdf({ ...p, generatedBy: who(req) }), fileName: 'Appointment Batch Summary.pdf', mimeType: PDF });
}));
router.get('/report/batches/excel', requirePrivilege('appointment.batches', 'view'), asyncHandler(async (req, res) => {
  const p = await reports.batchesForPrint(req.query, req.user);
  send(res, { buffer: await reportDocs.summaryWorkbook({ ...p, generatedBy: who(req) }), fileName: 'Appointment Batch Summary.xlsx', mimeType: XLSX, attachment: true });
}));
router.get('/report/batches/:id', requirePrivilege('appointment.batches', 'view'), asyncHandler(async (req, res) => {
  res.json({ data: await reports.getBatch(id(req.params.id), req.user) });
}));
router.get('/report/batches/:id/rows', requirePrivilege('appointment.batches', 'view'), asyncHandler(async (req, res) => {
  const r = await reports.batchRows(id(req.params.id), req.query, req.user);
  res.json({ data: r.items, meta: r.meta });
}));
router.get('/report/batches/:id/pdf', requirePrivilege('appointment.batches', 'view'), asyncHandler(async (req, res) => {
  const p = await reports.batchForPrint(id(req.params.id), req.query, req.user);
  send(res, { buffer: await reportDocs.batchPdf({ ...p, generatedBy: who(req) }), fileName: `Batch Signal Content ${fileSafe(p.b.batchNumber)}.pdf`, mimeType: PDF });
}));
router.get('/report/batches/:id/excel', requirePrivilege('appointment.batches', 'view'), asyncHandler(async (req, res) => {
  const p = await reports.batchForPrint(id(req.params.id), req.query, req.user);
  send(res, { buffer: await reportDocs.batchWorkbook({ ...p, generatedBy: who(req) }), fileName: `Batch Signal Content ${fileSafe(p.b.batchNumber)}.xlsx`, mimeType: XLSX, attachment: true });
}));
router.get('/report/history', requirePrivilege('appointment.history', 'view'), asyncHandler(async (req, res) => {
  const r = await reports.history(req.query, req.user);
  res.json({ data: { officer: r.officer, items: r.items }, meta: r.meta });
}));
router.get('/report/history/pdf', requirePrivilege('appointment.history', 'view'), asyncHandler(async (req, res) => {
  const p = await reports.historyForPrint(req.query, req.user, 'pdf');
  send(res, { buffer: await reportDocs.historyPdf({ ...p, generatedBy: who(req) }), fileName: p.officer ? `Appointment History ${fileSafe(p.officer.serviceNumber)}.pdf` : 'Appointment History.pdf', mimeType: PDF });
}));
router.get('/report/history/excel', requirePrivilege('appointment.history', 'view'), asyncHandler(async (req, res) => {
  const p = await reports.historyForPrint(req.query, req.user, 'excel');
  send(res, { buffer: await reportDocs.historyWorkbook({ ...p, generatedBy: who(req) }), fileName: p.officer ? `Appointment History ${fileSafe(p.officer.serviceNumber)}.xlsx` : 'Appointment History.xlsx', mimeType: XLSX, attachment: true });
}));
router.get('/report/postings', requirePrivilege('appointment.report', 'view'), asyncHandler(async (req, res) => {
  const r = await reports.postings(req.query, req.user);
  res.json({ data: r.items, summary: r.summary, meta: r.meta });
}));
router.get('/report/postings/pdf', requirePrivilege('appointment.report', 'view'), asyncHandler(async (req, res) => {
  const p = await reports.postingsForPrint(req.query, req.user);
  send(res, { buffer: await reportDocs.postingsPdf({ ...p, generatedBy: who(req) }), fileName: 'Appointment Report.pdf', mimeType: PDF });
}));
router.get('/report/postings/excel', requirePrivilege('appointment.report', 'view'), asyncHandler(async (req, res) => {
  const p = await reports.postingsForPrint(req.query, req.user);
  send(res, { buffer: await reportDocs.postingsWorkbook({ ...p, generatedBy: who(req) }), fileName: 'Appointment Report.xlsx', mimeType: XLSX, attachment: true });
}));

// ---- the record's Appointment tab ----
router.get('/officer/:serviceNumber/scheduled', requirePrivilege('officers.edit', 'view', { own: ownRecord }), asyncHandler(async (req, res) => {
  res.json({ data: await service.scheduledFor(String(req.params.serviceNumber).trim()) });
}));

module.exports = router;
