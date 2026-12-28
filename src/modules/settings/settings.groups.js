'use strict';

/*
 * The Settings page's group list: which settings each module shows, in what order, with a plain
 * label, a unit and the limits a value must stay within. A package that adds a setting adds its
 * seed row (INSERT IGNORE into `settings`) and one entry here.
 *
 *   key      the settings.setting_key
 *   label    plain English, as the page shows it
 *   unit     'months' | 'years' | 'age' | 'tries' | 'minutes' (S2's Sign-In Security)
 *   min,max  the whole numbers allowed
 *   help     what the number does, in plain words (shown under the value and in the Edit dialog)
 *   after    (optional) the key whose value this one must not be below (atLeast) or must exceed (above)
 *
 * A group may also have (LB1, LD1's Appointment card):
 *   perRank  { prefix, fallback, label, unit, min, max, help }: one value per rank, key prefix + the rank's code; a rank
 *            without its row uses the fallback key. Edit saves the ranks together (a missing row is added).
 *            LB2 adds the card's own words (column, subtitle, intro, bandsTitle, note; the page falls back to
 *            Appointment's) and skipTop: the highest rank has no value (an Admiral has no next rank).
 *   changes  true: the card shows a Changes log (who, when, what), read from the audit trail.
 *
 * LB3 (LD3's Exit / Retirement card) adds to perRank:
 *   pair     { prefix, fallback, column, short, unit, min, max }: a second value per rank (years of service beside the age);
 *            the first value's own short word goes in `short` ("LT, age: 50 to 55" in the Changes log and the confirmation)
 *   bands    [{ title, amber, red }]: the band items shown as Green (from the rank's value), Amber from, Red from
 *   bandsNote, aboveText: the words under the bands and of the "must be above" error ({value} stands for the number)
 *   plain    true: the Changes log shows the bare numbers
 */
const LIMITS = { months: [1, 600], age: [18, 80], years: [1, 60], tries: [3, 10], minutes: [1, 720] };

const HELP = {
  'appointment.due_months': "An officer appears on Appointment's due list once they have spent this many whole months on their current ship. Before that they are not listed. Raise it and fewer officers are due; lower it and more are.",
  'appointment.due_months.': "An officer of the rank appears on Appointment's due list once they have spent this many whole months on their current ship. Before that they are not listed.",
  'appointment.band_green_to': 'Months on the current ship from the rank\'s due month up to this number show a GREEN pill: newly due, plan the appointment. Below the due month the count shows without a colour.',
  'appointment.band_amber_to': 'Months above the green limit up to this number show an AMBER pill: waiting longer, deal with it soon. Above this number the pill turns RED: long overdue, deal with it first. Amber must end after green.',
  'promotion.due_months': "An officer appears on Promotion's due list once they have spent this many whole months in their current rank. Before that they are not listed.",
  'promotion.due_months.': "An officer of the rank appears on Promotion's due list once they have spent this many whole months in the rank, counted from the Seniority Date. Before that they are not listed.",
  'promotion.band_green_to': 'Months in rank from the rank\'s due month up to this number show a GREEN pill: newly due, prepare the promotion. Below the due month the count shows without a colour.',
  'promotion.band_amber_to': 'Months above the green limit up to this number show an AMBER pill: waiting longer, deal with it soon. Above this number the pill turns RED: long overdue, deal with it first. Must be higher than the green limit.',
  'retirement.age_due.': 'An officer of the rank is listed as due on reaching this age, or the years of service beside it, whichever comes first.',
  'retirement.service_due.': 'An officer of the rank is listed as due after this many whole years of service from the Date of Commission (the Date Enlisted when there is none), or at the age beside it.',
  'retirement.age_band_2': 'The Age pill turns AMBER from this age. From the rank\'s own age up to here it is GREEN; below the rank\'s age it shows without a colour.',
  'retirement.age_band_3': 'The Age pill turns RED from this age. Red must start after amber.',
  'retirement.service_band_2': 'The Years of Service pill turns AMBER from this many years. From the rank\'s own years up to here it is GREEN; below them it shows without a colour.',
  'retirement.service_band_3': 'The Years of Service pill turns RED from this many years. Red must start after amber.',
  // S2: the account lockout and Confirm It Is You
  'auth.lockout_attempts': 'A wrong password, code from the app or recovery code each counts. After this many in a row the account locks; a right sign-in starts the count again.',
  'auth.lockout_minutes': 'How long a locked account waits before it can sign in again. An administrator can unlock it sooner on Manage Users.',
  'auth.reauth_minutes': 'After Confirm It Is You (the password or a code), the sensitive actions go on without asking again for this long.',
};

const item = (key, label, unit, rule = {}) => ({ key, label, unit, min: LIMITS[unit][0], max: LIMITS[unit][1], help: HELP[key], ...rule });

const GROUPS = [
  {
    key: 'appointment',
    label: 'Appointment',
    perRank: { prefix: 'appointment.due_months.', fallback: 'appointment.due_months', label: 'Months on a ship before an officer is due', unit: 'months', min: 1, max: 120, help: HELP['appointment.due_months.'] },
    changes: true,
    items: [
      item('appointment.band_green_to', 'Green up to (months on the current ship)', 'months', { max: 120 }),
      item('appointment.band_amber_to', 'Amber up to (months on the current ship)', 'months', { max: 120, above: 'appointment.band_green_to' }),
    ],
  },
  {
    key: 'promotion',
    label: 'Promotion',
    perRank: {
      prefix: 'promotion.due_months.',
      fallback: 'promotion.due_months',
      label: 'Months in rank before an officer is due',
      unit: 'months',
      min: 1,
      max: 120,
      help: HELP['promotion.due_months.'],
      skipTop: true,
      column: 'Months in Rank',
      subtitle: "Who is due on List Of Officers Due, and the colour of the months in rank on Promotion's pages",
      intro: 'One value for each rank: an officer is listed as due once in the rank this many months, from the Seniority Date.',
      dialogTitle: 'Months in Rank Before an Officer Is Due',
      note: "Counted from the Seniority Date, the date of the officer's last promotion. An Admiral has no next rank.",
      bandsTitle: 'Months in rank',
      bandsDialogTitle: 'Months in Rank',
    },
    changes: true,
    items: [
      item('promotion.band_green_to', 'Green up to (months in rank)', 'months', { max: 120 }),
      item('promotion.band_amber_to', 'Amber up to (months in rank)', 'months', { max: 120, above: 'promotion.band_green_to' }),
    ],
  },
  {
    // LB3 (PLAN 9a decisions 1, 2 and 22): one pair per rank, age and years of service from the Date of Commission;
    // retirement.age_due and retirement.service_due stay as the values of a rank without its own row
    key: 'retirement',
    label: 'Exit / Retirement',
    perRank: {
      prefix: 'retirement.age_due.',
      fallback: 'retirement.age_due',
      label: 'Age or years of service at which an officer is due',
      unit: 'age',
      min: 18,
      max: 80,
      help: HELP['retirement.age_due.'],
      column: 'Age',
      short: 'age',
      pair: { prefix: 'retirement.service_due.', fallback: 'retirement.service_due', column: 'Years of Service', short: 'years of service', unit: 'years', min: 1, max: 60, help: HELP['retirement.service_due.'] },
      subtitle: "Who is due on Exit / Retirement's List Of Officers Due, and the colour of the age and the years of service on its pages",
      intro: 'One pair for each rank: an officer is listed as due on reaching the age, or the years of service from the Date of Commission, whichever comes first.',
      dialogTitle: 'Age or Years of Service Before an Officer Is Due',
      note: 'An officer is due on reaching either value of the rank. Years of service count from the Date of Commission.',
      bandsTitle: 'Age and years of service',
      bandsDialogTitle: 'Age and Years of Service',
      bands: [
        { title: 'Age', amber: 'retirement.age_band_2', red: 'retirement.age_band_3' },
        { title: 'Years of service', amber: 'retirement.service_band_2', red: 'retirement.service_band_3' },
      ],
      bandsNote: "Below the rank's own value, the figure shows without a colour.",
      aboveText: 'Red must start after amber ({value}).',
      plain: true,
    },
    changes: true,
    items: [
      item('retirement.age_band_2', 'Age amber from', 'age'),
      item('retirement.age_band_3', 'Age red from', 'age', { above: 'retirement.age_band_2' }),
      item('retirement.service_band_2', 'Service amber from', 'years'),
      item('retirement.service_band_3', 'Service red from', 'years', { above: 'retirement.service_band_2' }),
    ],
  },
  {
    // S2 (docs/waves/wave-5-security.md): the lockout and how long Confirm It Is You lasts; the rows come with migration
    // 710000, since a live server runs no seeds
    key: 'auth',
    label: 'Sign-In Security',
    items: [
      item('auth.lockout_attempts', 'Wrong tries in a row before an account locks', 'tries'),
      item('auth.lockout_minutes', 'Minutes an account stays locked', 'minutes'),
      item('auth.reauth_minutes', 'Minutes "Confirm It Is You" lasts', 'minutes', { max: 60 }),
    ],
  },
];

module.exports = { GROUPS };
