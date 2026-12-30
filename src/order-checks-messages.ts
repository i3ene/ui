export const orderChecksEn = {
  orderChecks: 'Please check',
  orderChecksHint:
    'These reports do not fit together. Nothing is blocked; correct what is wrong.',
  orderChecksMore: 'Show all {count}',
  orderCheck_step_skipped: 'A later step is done, this one is not: {steps}',
  orderCheck_steps_open: 'The pieces are finished, the step is not: {steps}',
  orderCheck_pieces_open: 'All steps are done, the pieces are not finished',
  orderCheck_same_time_twice: 'The same time twice: {person}, {day}, {minutes}',
  orderCheck_too_little_time:
    'Little time for what is done: {minutes} of {planned} planned',
  orderCheck_too_much_time: 'Much time: {minutes}, planned {planned}',
  orderTimes: 'Times',
  orderTimesOf: 'Times on {name}',
  orderTimesNone: 'No time is recorded on this order.',
  orderTimesFailed: 'The times could not be read.',
  workingTimeChangedBy: 'Corrected by {name}, {day}; before: {minutes}',
  workingTimeChangedNobody: 'somebody',
  workingTimeDurationOpen: 'open',
  workloadSpareDays: '{count} days to spare',
  workloadSpareDay: '1 day to spare',
  workloadSpareNone: 'No day to spare',
};

export const orderChecksDe: Record<keyof typeof orderChecksEn, string> = {
  orderChecks: 'Bitte prüfen',
  orderChecksHint:
    'Diese Meldungen passen nicht zusammen. Es ist nichts gesperrt; korrigiere, was nicht stimmt.',
  orderChecksMore: 'Alle {count} zeigen',
  orderCheck_step_skipped:
    'Ein späterer Schritt ist erledigt, dieser nicht: {steps}',
  orderCheck_steps_open:
    'Die Stücke sind fertig, der Schritt ist es nicht: {steps}',
  orderCheck_pieces_open:
    'Alle Schritte sind erledigt, die Stücke sind nicht fertig gemeldet',
  orderCheck_same_time_twice:
    'Dieselbe Zeit doppelt: {person}, {day}, {minutes}',
  orderCheck_too_little_time:
    'Wenig Zeit für das, was erledigt ist: {minutes} von geplanten {planned}',
  orderCheck_too_much_time: 'Viel Zeit: {minutes}, geplant {planned}',
  orderTimes: 'Zeiten',
  orderTimesOf: 'Zeiten auf {name}',
  orderTimesNone: 'Auf diesem Auftrag ist keine Zeit erfasst.',
  orderTimesFailed: 'Die Zeiten konnten nicht gelesen werden.',
  workingTimeChangedBy: 'Korrigiert von {name}, {day}; vorher: {minutes}',
  workingTimeChangedNobody: 'jemandem',
  workingTimeDurationOpen: 'offen',
  workloadSpareDays: 'noch {count} Tage Luft',
  workloadSpareDay: 'noch 1 Tag Luft',
  workloadSpareNone: 'kein Tag Luft mehr',
};
