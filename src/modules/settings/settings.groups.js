'use strict';

/*
 * The Settings page's group list: which settings each module shows, in what order, with a plain
 * label, a unit and the limits a value must stay within. A package that adds a setting adds its
 * seed row (INSERT IGNORE into `settings`) and one entry here.
 *
 *   key      the settings.setting_key
 *   label    plain English, as the page shows it
 *   unit     'months' | 'years' | 'age'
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
 */
const LIMITS = { months: [1, 600], age: [16, 70], years: [1, 50] };

const HELP = {
  'appointment.due_months': "An officer appears on Appointment's due list once they have spent this many whole months on their current ship. Before that they are not listed. Raise it and fewer officers are due; lower it and more are.",
  'appointment.due_months.': "An officer of the rank appears on Appointment's due list once they have spent this many whole months on their current ship. Before that they are not listed.",
  'appointment.band_green_to': 'Months on the current ship from the rank\'s due month up to this number show a GREEN pill: newly due, plan the appointment. Below the due month the count shows without a colour.',
  'appointment.band_amber_to': 'Months above the green limit up to this number show an AMBER pill: waiting longer, deal with it soon. Above this number the pill turns RED: long overdue, deal with it first. Amber must end after green.',
  'promotion.due_months': "An officer appears on Promotion's due list once they have spent this many whole months in their current rank. Before that they are not listed.",
  'promotion.due_months.': "An officer of the rank appears on Promotion's due list once they have spent this many whole months in the rank, counted from the Seniority Date. Before that they are not listed.",
  'promotion.band_green_to': 'Months in rank from the rank\'s due month up to this number show a GREEN pill: newly due, prepare the promotion. Below the due month the count shows without a colour.',
  'promotion.band_amber_to': 'Months above the green limit up to this number show an AMBER pill: waiting longer, deal with it soon. Above this number the pill turns RED: long overdue, deal with it first. Must be higher than the green limit.',
  'retirement.age_due': "An officer appears on Retirement's due list when they reach this age, or when they reach the years of service below, whichever comes first.",
  'retirement.service_due': "An officer appears on Retirement's due list after this many whole years of service, or at the age above, whichever comes first.",
  'retirement.age_band_1': 'The Age pill on the due list turns GREEN from this age: newly due, begin the retirement process. Ages below it show no colour.',
  'retirement.age_band_2': 'The Age pill turns AMBER from this age: getting close to the end, deal with it soon. Must be higher than the first threshold.',
  'retirement.age_band_3': 'The Age pill turns RED from this age: past the expected age, deal with it first. Must be higher than the second threshold.',
  'retirement.service_band_1': 'The Service pill on the due list turns GREEN from this many years of service: newly due, begin the retirement process. Fewer years show no colour.',
  'retirement.service_band_2': 'The Service pill turns AMBER from this many years: getting close to the end, deal with it soon. Must be higher than the first threshold.',
  'retirement.service_band_3': 'The Service pill turns RED from this many years: past the expected service, deal with it first. Must be higher than the second threshold.',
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
    key: 'retirement',
    label: 'Retirement',
    items: [
      item('retirement.age_due', 'Due for retirement at age', 'age'),
      item('retirement.service_due', 'Due for retirement after (years of service)', 'years'),
      item('retirement.age_band_1', 'Age pill, first threshold', 'age'),
      item('retirement.age_band_2', 'Age pill, second threshold', 'age', { above: 'retirement.age_band_1' }),
      item('retirement.age_band_3', 'Age pill, final threshold', 'age', { above: 'retirement.age_band_2' }),
      item('retirement.service_band_1', 'Service pill, first threshold (years)', 'years'),
      item('retirement.service_band_2', 'Service pill, second threshold (years)', 'years', { above: 'retirement.service_band_1' }),
      item('retirement.service_band_3', 'Service pill, final threshold (years)', 'years', { above: 'retirement.service_band_2' }),
    ],
  },
];

module.exports = { GROUPS };
