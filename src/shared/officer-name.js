'use strict';

/*
 * An account's name comes from its officer (every account belongs to one), written as the rest of the
 * app writes an officer's name: the rank's abbreviation, then surname, first name and middle name
 * ("CDRE ADMINISTRATOR HICO"). Select NAME_COLUMNS and join NAME_JOINS (the users table aliased `u`),
 * then read accountName(row) and accountInitials(row); nothing reads users.full_name.
 */
const NAME_COLUMNS = `rg.surname AS officer_surname, rg.first_name AS officer_first_name,
       rg.middle_name AS officer_middle_name, rr.name AS officer_rank_name, rr.code AS officer_rank_code`;
const NAME_JOINS = `LEFT JOIN officers rg ON rg.service_number = u.service_number
       LEFT JOIN ref_rank rr ON rr.id = rg.rank_id`;

const shortRank = (row) => row.officer_rank_code || row.officer_rank_name || '';

function accountName(row) {
  const person = [row.officer_surname, row.officer_first_name, row.officer_middle_name].filter(Boolean).join(' ');
  return [shortRank(row), person].filter(Boolean).join(' ') || row.username || '';
}

/** Surname and first name initials, no rank ("AH"). */
function accountInitials(row) {
  return [row.officer_surname, row.officer_first_name].filter(Boolean).map((w) => String(w)[0].toUpperCase()).join('') || null;
}

module.exports = { NAME_COLUMNS, NAME_JOINS, accountName, accountInitials };
