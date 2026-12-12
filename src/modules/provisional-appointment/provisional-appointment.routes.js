'use strict';

/*
 * /api/provisional-appointment. Screens and actions as in provisional-appointment.module.js.
 *
 *   GET    /options                               ships, posting types, today, the latest WEF       any provisional-appointment screen
 *   GET    /officer/:serviceNumber                 a current officer's details and the appointment that stops another   proposal add
 *   GET    /appointments?postingType&q&page             the appointments not yet printed (25 a page)            proposal or report view
 *   GET    /appointments/:id                            one appointment                                         proposal or report view
 *   POST   /appointments                                Appoint Officer                                          proposal add
 *   DELETE /appointments/:id                            Remove (only before printing)                     proposal delete
 *   GET    /appointments/:id/letter                     Appointment Letter (PDF; marks nothing printed)         proposal view
 *   GET    /report/types?postingType              the posting types with the count waiting; for one type whether
 *                                                 every appointment can be printed now                    report view
 *   GET    /report/preview?postingType            Preview Appointment Form (PDF; marks nothing)           report view
 *   POST   /report/print                          Print and Mark Printed { postingType }            report edit
 *   GET    /forms?postingType&q&page   /forms/:id   the printed forms, one with its officers          report view
 *   GET    /forms/:id/pdf                         Reprint Form (changes nothing)                    report view
 *   GET    /upload/template                       the workbook to fill in                           upload view
 *   POST   /upload/check   /upload/check.xlsx     every row checked, nothing written; the rows not ready as a workbook   upload add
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

const ANY = requireAnyPrivilege([['appointment.provisional', 'view'], ['appointment.provisional-report', 'view'], ['appointment.upload', 'view']]);
const APPOINTMENTS_VIEW = requireAnyPrivilege([['appointment.provisional', 'view'], ['appointment.provisional-report', 'view']]);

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
router.delete('/appointments/:id', requirePrivilege('appointment.provisional', 'delete'), asyncHandler(async (req, res) => {
  res.json({ data: await service.removeAppointment(id(req.params.id), req.actor) });
}));
router.get('/appointments/:id/letter', requirePrivilege('appointment.provisional', 'view'), asyncHandler(async (req, res) => {
  const d = await service.letterData(id(req.params.id));
  send(res, { buffer: await docs.letterPdf({ ...d, generatedBy: who(req) }), fileName: `Provisional Appointment Letter ${fileSafe(d.appointment.serviceNumber)}.pdf`, mimeType: PDF });
}));

// ---- Provisional Appointment Report ----
router.get('/report/types', requirePrivilege('appointment.provisional-report', 'view'), asyncHandler(async (req, res) => {
  res.json({ data: await service.reportTypes(req.query) });
}));
router.get('/report/preview', requirePrivilege('appointment.provisional-report', 'view'), asyncHandler(async (req, res) => {
  const p = await service.previewData(req.query.postingType);
  send(res, { buffer: await docs.formPdf({ form: null, postingType: p.postingType, appointments: p.appointments, generatedBy: who(req) }), fileName: `Provisional Appointment Form ${p.postingType} (preview).pdf`, mimeType: PDF });
}));
router.post('/report/print', requirePrivilege('appointment.provisional-report', 'edit'), asyncHandler(async (req, res) => {
  res.json({ data: await service.printForm(req.body || {}, req.actor) });
}));
router.get('/forms', requirePrivilege('appointment.provisional-report', 'view'), asyncHandler(async (req, res) => {
  const r = await service.listForms(req.query);
  res.json({ data: r.items, meta: r.meta });
}));
router.get('/forms/:id', requirePrivilege('appointment.provisional-report', 'view'), asyncHandler(async (req, res) => {
  res.json({ data: await service.getForm(id(req.params.id)) });
}));
router.get('/forms/:id/pdf', requirePrivilege('appointment.provisional-report', 'view'), asyncHandler(async (req, res) => {
  const r = await service.getForm(id(req.params.id));
  send(res, { buffer: await docs.formPdf({ form: r.form, postingType: r.form.postingType, appointments: r.appointments, generatedBy: who(req) }), fileName: `Provisional Appointment Form ${r.form.formNumber}.pdf`, mimeType: PDF });
}));

// ---- Excel Upload ----
router.get('/upload/template', requirePrivilege('appointment.upload', 'view'), asyncHandler(async (req, res) => {
  send(res, { buffer: await upload.template(), fileName: 'Provisional Appointment Upload Template.xlsx', mimeType: XLSX, attachment: true });
}));
router.post('/upload/check', requirePrivilege('appointment.upload', 'add'), parseValidatedExcel, asyncHandler(async (req, res) => {
  res.json({ data: { fileName: req.file.originalname, ...(await upload.check(req.file.buffer)) } });
}));
router.post('/upload/check.xlsx', requirePrivilege('appointment.upload', 'add'), parseValidatedExcel, asyncHandler(async (req, res) => {
  const r = await upload.check(req.file.buffer);
  send(res, { buffer: await upload.errorsWorkbook(r), fileName: 'Provisional Appointment Rows Not Ready.xlsx', mimeType: XLSX, attachment: true });
}));
router.post('/upload', requirePrivilege('appointment.upload', 'add'), parseValidatedExcel, asyncHandler(async (req, res) => {
  res.json({ data: { fileName: req.file.originalname, ...(await upload.importFile(req.file.buffer, req.file.originalname, req.actor)) } });
}));

module.exports = router;
