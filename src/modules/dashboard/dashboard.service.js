'use strict';

const dashboardRepo = require('./dashboard.repo');
const { passportPhotoUrl } = require('../../shared/officer-photo');
const appraisalRepo = require('../career/career.repo');

async function getSummary() {
  const [members, byRank, byBranch, recent, appraisals, appointment, discipline, retirement] = await Promise.all([
    dashboardRepo.getOfficersCounts(),
    dashboardRepo.getCurrentByRank(),
    dashboardRepo.getCurrentByBranch(),
    dashboardRepo.getRecentlyCommissioned(5),
    appraisalRepo.dashboardCounts(),
    dashboardRepo.getAppointmentCounts(),
    dashboardRepo.getDisciplineCounts(),
    dashboardRepo.getRetirementCounts(),
  ]);

  return {
    // the Officers tile (every officer, current and RTD), one tile per active branch, Recently Commissioned (SB4)
    members,
    currentByRank: byRank,
    currentByBranch: byBranch,
    recentlyCommissioned: recent.map((officer) => {
      const { passport_photo_path: photoPath, ...safeOfficer } = officer;
      return {
        ...safeOfficer,
        passport_photo_url: passportPhotoUrl(officer.service_number, photoPath),
      };
    }),
    // the tiles of the other modules, counted from their own tables
    appointment,
    discipline,
    retirement,
    // Career & Advancement (WP12): appraisals recorded this month (cancelled ones left out) and the open periods
    appraisals: {
      month: appraisals.month,
      openPeriods: appraisals.openPeriods,
      total: appraisals.month,
    },
  };
}

module.exports = {
  getSummary,
};
