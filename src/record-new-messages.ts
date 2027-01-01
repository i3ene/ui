// The create pages for orders, purchase orders, receipts, users and roles.
export const recordNewEn = {
  orderNew: 'New order',
  orderNewIntro:
    'Choose the customer and the articles. The order is saved as a draft and gets its number when you confirm it.',
  orderSubjectHelp: 'Printed below the order number, e.g. the machine.',
  orderLineLimit: 'An order holds at most 50 lines.',
  orderNewSaved: 'Order saved as a draft',
  orderNewAnother: 'Another order',
  orderNewDone: 'Order confirmed:',
  orderMailNotLinked:
    'The order is saved, but the mail could not be linked to it. Link it in the inbox.',
  orderForUnit:
    'For {serial}. Check what is filled in, add the prices that are missing and save.',
  orderForUnitFailed:
    'The product could not be read. Enter the order by hand or reload the page.',
  purchaseNew: 'New purchase order',
  purchaseNewItem: 'Article or description',
  purchaseNewItemHint: 'Type the article no. or part of the name.',
  purchaseNewNoArticle: 'No article matches “{text}”.',
  purchaseNewNext: 'What happens next',
  purchaseNewNextText:
    'The purchase order is saved as a draft. Check it and issue it afterwards; only then is it binding.',
  purchaseNewKinds:
    'Articles go into the warehouse when they arrive. A text line, such as freight or a tool, is bought but never stocked.',
  purchaseNewCreated: 'Draft for {supplier} created.',
  receiptNewArrived: 'Still to unpack',
  receiptNewNothing:
    'Nothing is open on this purchase order. There is nothing left to book.',
  userNewIntro:
    'Only the e-mail address is required. You get a link with which the person sets their password.',
  userNewPerson: 'Person',
  userNewRolesHint:
    'The roles decide what the person may do in this company. Without a role there is no access. You can change them at any time.',
  userNewAnother: 'Another person',
  userNewDone: 'Back to the users',
  roleNewIntro:
    'Give the role a name and tick what it may do. You can copy the permissions of another role.',
  roleNewBasics: 'Role',
  roleNewNameHint: 'What the people do, for example Shipping.',
  roleNewPermissions: 'Permissions',
  roleNewChosen: '{count} permissions chosen',
};

export const recordNewDe: typeof recordNewEn = {
  orderNew: 'Neuer Auftrag',
  orderNewIntro:
    'Wähle den Kunden und die Artikel. Der Auftrag wird als Entwurf gespeichert und bekommt seine Nummer, wenn du ihn bestätigst.',
  orderSubjectHelp: 'Steht unter der Auftragsnummer, z. B. die Maschine.',
  orderLineLimit: 'Ein Auftrag hat höchstens 50 Positionen.',
  orderNewSaved: 'Auftrag als Entwurf gespeichert',
  orderNewAnother: 'Weiterer Auftrag',
  orderNewDone: 'Auftrag bestätigt:',
  orderMailNotLinked:
    'Der Auftrag ist gespeichert, aber die Mail konnte nicht zugeordnet werden. Ordne sie im Posteingang zu.',
  orderForUnit:
    'Für {serial}. Prüfe, was ausgefüllt ist, ergänze fehlende Preise und speichere.',
  orderForUnitFailed:
    'Das Produkt konnte nicht gelesen werden. Gib den Auftrag von Hand ein oder lade die Seite neu.',
  purchaseNew: 'Neue Bestellung',
  purchaseNewItem: 'Artikel oder Beschreibung',
  purchaseNewItemHint: 'Tippe die Artikelnr. oder einen Teil des Namens.',
  purchaseNewNoArticle: 'Kein Artikel passt zu „{text}“.',
  purchaseNewNext: 'So geht es weiter',
  purchaseNewNextText:
    'Die Bestellung wird als Entwurf gespeichert. Prüfe sie und löse sie danach aus; erst dann ist sie verbindlich.',
  purchaseNewKinds:
    'Artikel kommen beim Wareneingang ins Lager. Eine Textposition, etwa Fracht oder ein Werkzeug, wird gekauft, aber nie eingelagert.',
  purchaseNewCreated: 'Entwurf für {supplier} angelegt.',
  receiptNewArrived: 'Noch auszupacken',
  receiptNewNothing:
    'Zu dieser Bestellung ist nichts mehr offen. Es gibt nichts zu buchen.',
  userNewIntro:
    'Pflicht ist nur die E-Mail-Adresse. Du bekommst einen Link, mit dem die Person ihr Passwort festlegt.',
  userNewPerson: 'Person',
  userNewRolesHint:
    'Die Rollen legen fest, was die Person in dieser Firma darf. Ohne Rolle hat sie keinen Zugriff. Du kannst sie jederzeit ändern.',
  userNewAnother: 'Weitere Person',
  userNewDone: 'Zurück zu den Benutzern',
  roleNewIntro:
    'Gib der Rolle einen Namen und hake an, was sie darf. Du kannst die Berechtigungen einer anderen Rolle übernehmen.',
  roleNewBasics: 'Rolle',
  roleNewNameHint: 'Was die Leute tun, zum Beispiel Versand.',
  roleNewPermissions: 'Berechtigungen',
  roleNewChosen: '{count} Berechtigungen gewählt',
};
