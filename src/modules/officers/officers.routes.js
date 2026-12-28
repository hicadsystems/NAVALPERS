'use strict';

const express = require('express');
const officersService = require('./officers.service');
const { requireAuth } = require('../../middleware/auth');
const authService = require('../auth/auth.service');
const { requirePrivilege, requireAnyPrivilege } = require('../../middleware/access');
const {
  persistValidatedPhoto,
  persistValidatedDocument,
  parseValidatedExcel,
} = require('../../middleware/upload');
const { asyncHandler } = require('../../shared/errors');

const router = express.Router();

router.use(requireAuth);

// An officer reading their own record (View My Details): its photo, printouts and documents.
const ownRecord = (req) => req.can('officers.my-details', 'view')
  && !!req.user.serviceNumber
  && String(req.params.serviceNumber || '').trim().toUpperCase() === String(req.user.serviceNumber).toUpperCase();
// What the person may do with documents (SB3, wave 2s decision 12): ordinary ones under View Document (or their own
// record), confidential ones only under View Confidential Doc. The service hides what they may not see.
const documentAccess = (req) => ({
  ordinary: req.can('officers.documents', 'view') || ownRecord(req),
  confidential: req.can('officers.confidential', 'view'),
  addOrdinary: req.can('officers.documents', 'add'),
  addConfidential: req.can('officers.confidential', 'add'),
  deleteOrdinary: req.can('officers.documents', 'delete'),
  deleteConfidential: req.can('officers.confidential', 'delete'),
});
// the documents a record's reader sees in its Documents tab and counts
const recordDocuments = (req) => ({ ordinary: true, confidential: req.can('officers.confidential', 'view') });
const ownPassportPhoto = (req) => req.params.kind === 'passport'
  && !!req.user.serviceNumber
  && String(req.params.serviceNumber || '').trim().toUpperCase() === String(req.user.serviceNumber).toUpperCase();

// ============================================================================
// Static routes FIRST (before /:serviceNumber)
// ============================================================================

router.get(
  '/',
  requireAnyPrivilege([['officers.list', 'view'], ['officers.documents', 'view']]),
  asyncHandler(async (req, res) => {
    const result = await officersService.listOfficers(req.query);
    res.json({
      data: result.items,
      meta: {
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        totalPages: result.totalPages,
      },
    });
  })
);

// The officer search select (public/js/ui/officer-search.js): 10 suggestions a request, for every screen
// that picks an officer by service number or name, so each of those screens' privileges opens it.
router.get(
  '/search',
  requireAnyPrivilege([
    ['officers.list', 'view'], ['officers.edit', 'view'], ['officers.documents', 'view'], ['officers.confidential', 'view'],
    ['admin.users', 'add'], ['admin.users', 'view'], ['admin.password', 'view'], ['admin.audit', 'view'],
    ['disciplinary.initiate', 'add'], ['disciplinary.pending', 'view'], ['disciplinary.concluded', 'view'], ['disciplinary.report', 'view'],
    ['appointment.provisional', 'add'],
  ]),
  asyncHandler(async (req, res) => {
    const r = await officersService.searchOfficers(req.query);
    res.json({ data: r.items, meta: { offset: r.offset, limit: r.limit, hasMore: r.hasMore } });
  })
);

router.get(
  '/me',
  requirePrivilege('officers.my-details', 'view'),
  asyncHandler(async (req, res) => {
    const data = await officersService.getMyDetails(req.user, recordDocuments(req));
    res.json({ data });
  })
);

router.get(
  '/export',
  requirePrivilege('officers.list', 'view'),
  asyncHandler(async (req, res) => {
    const out = await officersService.exportOfficersList(req.query, req.user.fullName || req.user.username);
    const disposition = out.inline ? 'inline' : 'attachment';
    res.setHeader('Content-Type', out.mimeType);
    res.setHeader('Content-Disposition', `${disposition}; filename="${out.fileName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(out.buffer);
  })
);

router.get(
  '/batch-template',
  requirePrivilege('officers.upload', 'view'),
  asyncHandler(async (_req, res) => {
    const out = await officersService.generateBatchTemplate();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${out.fileName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(out.buffer);
  })
);

router.post(
  '/batch-upload',
  requirePrivilege('officers.upload', 'add'),
  parseValidatedExcel,
  asyncHandler(async (req, res) => {
    const summary = await officersService.processBatchUpload(req.file.buffer, req.actor);
    res.json({ data: summary });
  })
);

router.post(
  '/',
  requirePrivilege('officers.new', 'add'),
  asyncHandler(async (req, res) => {
    const dossier = await officersService.createOfficer(req.body, req.actor, recordDocuments(req));
    res.status(201).json({ data: dossier });
  })
);

// ============================================================================
// Parameterised /:serviceNumber routes
// ============================================================================

router.get(
  '/:serviceNumber',
  requireAnyPrivilege([['officers.edit', 'view'], ['officers.list', 'view']]),
  asyncHandler(async (req, res) => {
    const dossier = await officersService.getFullDossier(req.params.serviceNumber, recordDocuments(req));
    res.json({ data: dossier });
  })
);

router.put(
  '/:serviceNumber',
  requirePrivilege('officers.edit', 'edit'),
  asyncHandler(async (req, res) => {
    const dossier = await officersService.updateOfficer(req.params.serviceNumber, req.body, req.actor, recordDocuments(req));
    res.json({ data: dossier });
  })
);

router.delete(
  '/:serviceNumber',
  requirePrivilege('officers.edit', 'delete'),
  asyncHandler(async (req, res) => {
    const result = await officersService.deleteOfficer(req.params.serviceNumber, req.actor);
    res.json({ data: result });
  })
);

// Dossier & Per-Tab PDFs
router.get(
  '/:serviceNumber/pdf',
  requirePrivilege('officers.edit', 'view', { own: ownRecord }),
  asyncHandler(async (req, res) => {
    const out = await officersService.exportOfficerDossierPdf(req.params.serviceNumber, req.user.fullName || req.user.username);
    const disp = req.query.download === '1' ? 'attachment' : 'inline';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${disp}; filename="${out.fileName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(out.buffer);
  })
);

// the Nigerian Navy Officers Profile (SB2)
router.get(
  '/:serviceNumber/profile/pdf',
  requirePrivilege('officers.edit', 'view', { own: ownRecord }),
  asyncHandler(async (req, res) => {
    const out = await officersService.exportOfficerProfilePdf(req.params.serviceNumber, req.user.fullName || req.user.username);
    const disp = req.query.download === '1' ? 'attachment' : 'inline';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${disp}; filename="${out.fileName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(out.buffer);
  })
);

router.get(
  '/:serviceNumber/tabs/:tabKey/pdf',
  requirePrivilege('officers.edit', 'view', { own: ownRecord }),
  asyncHandler(async (req, res) => {
    const out = await officersService.exportOfficerTabPdf(
      req.params.serviceNumber,
      req.params.tabKey,
      req.user.fullName || req.user.username
    );
    const disp = req.query.download === '1' ? 'attachment' : 'inline';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${disp}; filename="${out.fileName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(out.buffer);
  })
);

// Photos (:kind = passport | next-of-kin)
router.post(
  '/:serviceNumber/photo/:kind',
  requireAnyPrivilege([['officers.edit', 'edit'], ['officers.new', 'add']]),
  persistValidatedPhoto,
  asyncHandler(async (req, res) => {
    const officer = await officersService.saveOfficerPhoto(
      req.params.serviceNumber,
      req.params.kind,
      req.savedPhoto,
      req.actor
    );
    res.json({ data: { officer } });
  })
);

router.get(
  '/:serviceNumber/photo/:kind',
  requireAnyPrivilege([
    ['officers.edit', 'view'], ['officers.list', 'view'], ['officers.documents', 'view'], ['officers.confidential', 'view'], ['admin.users', 'view'],
  ], { own: (req) => ownRecord(req) || ownPassportPhoto(req) }),
  asyncHandler(async (req, res) => {
    const file = await officersService.resolveOfficerPhotoFile(
      req.params.serviceNumber,
      req.params.kind
    );
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.sendFile(file.diskPath);
  })
);

// Documents (Navpers / View Document & 10th Profile Tab, and View Confidential Doc: ?confidential=1 lists only those)
router.get(
  '/:serviceNumber/documents',
  requireAnyPrivilege([['officers.documents', 'view'], ['officers.confidential', 'view']], { own: ownRecord }),
  asyncHandler(async (req, res) => {
    const bundle = await officersService.getDocumentsBundle(req.params.serviceNumber, req.query, documentAccess(req));
    res.json({ data: bundle });
  })
);

router.post(
  '/:serviceNumber/documents',
  requireAnyPrivilege([['officers.documents', 'add'], ['officers.confidential', 'add']]),
  persistValidatedDocument,
  asyncHandler(async (req, res) => {
    const bundle = await officersService.uploadOfficerDocument(
      req.params.serviceNumber,
      req.body,
      req.savedDocument,
      req.actor,
      documentAccess(req)
    );
    res.status(201).json({ data: bundle });
  })
);

router.get(
  '/:serviceNumber/documents/:docId/file',
  requireAnyPrivilege([['officers.documents', 'view'], ['officers.confidential', 'view']], { own: ownRecord }),
  asyncHandler(async (req, res) => {
    const file = await officersService.resolveOfficerDocumentFile(
      req.params.serviceNumber,
      req.params.docId,
      req.actor,
      documentAccess(req),
      // a confidential document opens only after Confirm It Is You (S2)
      { download: req.query.download === '1', confirmed: await authService.isConfirmed(req.user) }
    );
    const forceDownload =
      req.query.download === '1'
      || (!file.mimeType.startsWith('image/') && file.mimeType !== 'application/pdf');
    const disp = forceDownload ? 'attachment' : 'inline';
    const safeDownloadName = file.originalName.replace(/["\r\n]/g, '_');

    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `${disp}; filename="${safeDownloadName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.sendFile(file.diskPath);
  })
);

router.delete(
  '/:serviceNumber/documents/:docId',
  requireAnyPrivilege([['officers.documents', 'delete'], ['officers.confidential', 'delete']]),
  asyncHandler(async (req, res) => {
    const bundle = await officersService.deleteOfficerDocument(
      req.params.serviceNumber,
      req.params.docId,
      req.actor,
      documentAccess(req)
    );
    res.json({ data: bundle });
  })
);

// Generic Child Tab CRUD (:tabKey = next-of-kin | spouse | children | promotion | appointment | training | education | language)
router.get(
  '/:serviceNumber/records/:tabKey',
  requirePrivilege('officers.edit', 'view', { own: ownRecord }),
  asyncHandler(async (req, res) => {
    const result = await officersService.listChildRecords(req.params.serviceNumber, req.params.tabKey);
    res.json({ data: result });
  })
);

router.post(
  '/:serviceNumber/records/:tabKey',
  requirePrivilege('officers.edit', 'add'),
  asyncHandler(async (req, res) => {
    const result = await officersService.createChildRecord(
      req.params.serviceNumber,
      req.params.tabKey,
      req.body,
      req.actor
    );
    res.status(201).json({ data: result });
  })
);

router.put(
  '/:serviceNumber/records/:tabKey/:rowId',
  requirePrivilege('officers.edit', 'edit'),
  asyncHandler(async (req, res) => {
    const result = await officersService.updateChildRecord(
      req.params.serviceNumber,
      req.params.tabKey,
      req.params.rowId,
      req.body,
      req.actor
    );
    res.json({ data: result });
  })
);

router.delete(
  '/:serviceNumber/records/:tabKey/:rowId',
  requirePrivilege('officers.edit', 'delete'),
  asyncHandler(async (req, res) => {
    const result = await officersService.deleteChildRecord(
      req.params.serviceNumber,
      req.params.tabKey,
      req.params.rowId,
      req.actor
    );
    res.json({ data: result });
  })
);

module.exports = router;
