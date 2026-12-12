/*
 * officer names: how an officer is named on screen, the same everywhere.
 *
 *   shortRank(r)                       'LCDR' (the rank's code, else its name)
 *   officerName(r)                     'LCDR OKONKWO CHUKWUEMEKA IFEANYI' (the record head, search)
 *   personName(r)                     'OKONKWO CHUKWUEMEKA IFEANYI' (for initials and lists)
 */
export function shortRank(r = {}) {
  return r.rank_code || r.rank_name || '';
}

export function personName(r = {}) {
  return r.full_name || [r.surname, r.first_name, r.middle_name].filter(Boolean).join(' ');
}

export function officerName(r = {}) {
  return [shortRank(r), personName(r)].filter(Boolean).join(' ');
}
