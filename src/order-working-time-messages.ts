// Who worked how long on which line of an order (core#730).
export const orderWorkingTimeEn = {
  workTime: 'Working time',
  workTimeRecord: 'Record time',
  workTimeSave: 'Save time',
  workTimeHelp: 'Your own work on order {order}. The invoice does not change.',
  workTimeNone: 'No working time recorded yet.',
  workTimeLine: 'Order line',
  workTimeLineGone: 'No longer on the order',
  workTimeDay: 'Day',
  workTimePerson: 'Person',
  workTimeHours: 'Hours',
  workTimeNote: 'Note',
  workTimeSold: 'of {quantity} sold',
  workTimeTotal: 'Total',
  workTimeRemove: 'Remove',
  workTimeRemoveTitle: 'Remove this entry?',
  workTimeRemoveText:
    '{hours} on {day} no longer count. To correct an entry, remove it and record it again.',
  workTimeNeedHours:
    'Enter the hours of one day, for example 2.5: more than 0, at most 24, with at most two decimals.',
  workTimeNeedDay: 'Enter the day of the work, today at the latest.',
  workTimeUnavailable: 'The working time could not be read. Try again later.',
  workTimeDenied: 'You cannot record working time in this company.',
  workTimeRefused:
    'Sales did not accept the entry. Read the order again and check the entry.',
  workTimeUnknown:
    'No answer from Sales. Try again: the entry is not saved twice.',
} satisfies Record<string, string>;

export const orderWorkingTimeDe: Record<
  keyof typeof orderWorkingTimeEn,
  string
> = {
  workTime: 'Arbeitszeit',
  workTimeRecord: 'Zeit erfassen',
  workTimeSave: 'Zeit speichern',
  workTimeHelp:
    'Deine eigene Arbeit am Auftrag {order}. Die Rechnung ändert sich nicht.',
  workTimeNone: 'Noch keine Arbeitszeit erfasst.',
  workTimeLine: 'Auftragsposition',
  workTimeLineGone: 'Nicht mehr im Auftrag',
  workTimeDay: 'Tag',
  workTimePerson: 'Person',
  workTimeHours: 'Stunden',
  workTimeNote: 'Notiz',
  workTimeSold: 'von {quantity} verkauft',
  workTimeTotal: 'Gesamt',
  workTimeRemove: 'Entfernen',
  workTimeRemoveTitle: 'Diesen Eintrag entfernen?',
  workTimeRemoveText:
    '{hours} am {day} zählen dann nicht mehr. Zum Korrigieren den Eintrag entfernen und neu erfassen.',
  workTimeNeedHours:
    'Gib die Stunden eines Tages ein, z. B. 2,5: mehr als 0, höchstens 24, mit höchstens zwei Nachkommastellen.',
  workTimeNeedDay: 'Gib den Tag der Arbeit an, spätestens heute.',
  workTimeUnavailable:
    'Die Arbeitszeit konnte nicht gelesen werden. Versuche es später erneut.',
  workTimeDenied: 'Du kannst in dieser Firma keine Arbeitszeit erfassen.',
  workTimeRefused:
    'Der Verkauf hat den Eintrag nicht angenommen. Lies den Auftrag neu und prüfe den Eintrag.',
  workTimeUnknown:
    'Keine Antwort vom Verkauf. Versuche es erneut: Der Eintrag wird nicht doppelt gespeichert.',
};
