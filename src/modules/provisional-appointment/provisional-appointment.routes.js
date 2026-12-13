'use strict';

/*
 * /api/provisional-appointment. Screens and actions as in provisional-appointment.module.js (LB1, LD1's design).
 *
 *   GET    /options                               ships, Appointed As list, Signal Codes in use, today, the latest WEF
 *                                                                                           any provisional-appointment screen
 *   GET    /officer/:serviceNumber                 a current officer's details and what stops another appointment   provisional add
 *   GET    /appointments?signal&status&q&page      the provisional appointments (25 a page), three figures     provisional view
 *   GET    /appointments/:id                       one appointment                                    provisional view
 *   POST   /appointments                           New Provisional Appointment (moves now, or schedules the move)   provisional add
 *   PUT    /appointments/:id/appointed-as          Set Appointed As (only when an upload left it empty)   provisional edit
 *   DELETE /appointments/:id                       Remove (only while scheduled)                      provisional delete
 *   GET    /letter?signal                          Appointment Letter: every provisional appointment on one Signal Code (PDF)
 *                                                                                           provisional view
 *   GET    /upload/template                       the Navpers workbook to fill in                     upload view
 *   POST   /upload/check   /upload/check.xlsx     every row checked, nothing written; Rows To Check as a workbook   upload add
 *   POST   /upload                                import the ready rows (one transaction)           upload add
 */
const express = require('express');
const service = require('./provisional-appointment.service');
const docs = require('./provisional-appointment.documents');
const upload = require('./provisional-appointment.upload');
const { requireAuth } = require('../../middleware/auth');
const { requirePrivilege, requireAnyPrivilege } = require('../../middleware/access');
const { parseValidatedExcel } = require('../../middleware/upload');
const { asyncHandler } = require('../../shared/errors');
const { fileSafe } = require('../../shared/file-name');

const router = express.Router();
router.use(requireAuth);

const ANY = requireAnyPrivilege([['appointment.provisional', 'view'], ['appointment.upload', 'view']]);
const APPOINTMENTS_VIEW = requirePrivilege('appointment.provisional', 'view');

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
  res.json({ data: await service.options() });
}));

// ---- Provisional Appointment ----
router.get('/officer/:serviceNumber', requirePrivilege('appointment.provisional', 'add'), asyncHandler(async (req, res) => {
  res.json({ data: await service.officerDetails(req.params.serviceNumber) });
}));
router.get('/appointments', APPOINTMENTS_VIEW, asyncHandler(async (req, res) => {
  const r = await service.listAppointments(req.query);
  res.json({ data: r.items, summary: r.summary, meta: r.meta });
}));
router.get('/appointments/:id', APPOINTMENTS_VIEW, asyncHandler(async (req, res) => {
  res.json({ data: await service.getAppointment(id(req.params.id)) });
}));
router.post('/appointments', requirePrivilege('appointment.provisional', 'add'), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await service.createAppointment(req.body || {}, req.actor) });
}));
router.put('/appointments/:id/appointed-as', requirePrivilege('appointment.provisional', 'edit'), asyncHandler(async (req, res) => {
  res.json({ data: await service.setAppointedAs(id(req.params.id), req.body || {}, req.actor) });
}));
router.delete('/appointments/:id', requirePrivilege('appointment.provisional', 'delete'), asyncHandler(async (req, res) => {
  res.json({ data: await service.removeAppointment(id(req.params.id), req.actor) });
}));
router.get('/letter', requirePrivilege('appointment.provisional', 'view'), asyncHandler(async (req, res) => {
  const d = await service.letterData(req.query.signal);
  send(res, { buffer: await docs.letterPdf({ ...d, generatedBy: who(req) }), fileName: `Appointment Letter ${fileSafe(d.signal)}.pdf`, mimeType: PDF });
}));

// ---- Excel Upload ----
router.get('/upload/template', requirePrivilege('appointment.upload', 'view'), asyncHandler(async (req, res) => {
  send(res, { buffer: await upload.template(), fileName: 'Navpers Upload Template.xlsx', mimeType: XLSX, attachment: true });
}));
router.post('/upload/check', requirePrivilege('appointment.upload', 'add'), parseValidatedExcel, asyncHandler(async (req, res) => {
  res.json({ data: { fileName: req.file.originalname, ...(await upload.check(req.file.buffer)) } });
}));
router.post('/upload/check.xlsx', requirePrivilege('appointment.upload', 'add'), parseValidatedExcel, asyncHandler(async (req, res) => {
  const r = await upload.check(req.file.buffer);
  send(res, { buffer: await upload.errorsWorkbook(r), fileName: 'Navpers Rows To Check.xlsx', mimeType: XLSX, attachment: true });
}));
router.post('/upload', requirePrivilege('appointment.upload', 'add'), parseValidatedExcel, asyncHandler(async (req, res) => {
  res.json({ data: { fileName: req.file.originalname, ...(await upload.importFile(req.file.buffer, req.file.originalname, req.actor)) } });
}));

module.exports = router;
