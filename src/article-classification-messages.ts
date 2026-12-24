import type { Nominal } from './article-classification-api';

/** Exact decimal text with the reader's decimal mark and no grouping, as it
 * is shown and typed: "7,1" in German. */
export function localDecimal(locale: string, value: string): string {
  const mark = new Intl.NumberFormat(locale).format(1.5).charAt(1);
  return value.replace('.', mark);
}

export function nominalLabel(
  nominal: Nominal,
  translate: (
    key: 'classificationTrue' | 'classificationFalse' | 'assignmentKnownNone',
  ) => string,
  locale: string,
): string {
  if (nominal.type === 'boolean')
    return translate(
      nominal.value ? 'classificationTrue' : 'classificationFalse',
    );
  // "7,1 KG" in German: the number in the reader's format, the unit as recorded.
  if (nominal.type === 'decimal')
    return `${localDecimal(locale, nominal.value)} ${nominal.unit}`;
  if (nominal.type === 'multi_select')
    return nominal.values.length
      ? nominal.values.join(', ')
      : translate('assignmentKnownNone');
  return String(nominal.value);
}

export const classificationEn = {
  classCompose: 'Compose an article class',
  classComposeNext: 'Compose the next class revision',
  classComposeIntro:
    'A class says which attributes similar articles have. Once published, a revision never changes; existing article assignments keep their revision.',
  classSourceRevision: 'Open source revision',
  classNoLabelInheritance:
    'Enter the labels and synonyms for this revision. Earlier translations do not carry over.',
  classReadSourceAgain: 'Read source revision again',
  classFindDefinitions: 'Add an attribute',
  classFindDefinitionsHint: 'Is the attribute missing?',
  classNoDefinitions: 'No matching attribute found.',
  classSelectDefinition: 'Choose one of these attributes.',
  classDuplicateSlot: 'This definition is already in the class.',
  classSlotLimit: 'A class can have at most 16 attributes.',
  classFindPlaceholder: 'Name or synonym',
  classNameHint: 'What the articles have in common, for example Drive motor.',
  classTranslations: 'Translations',
  classAddSlot: 'Add definition',
  classSlotAdded: 'Definition added as optional.',
  classRemoveSlot: 'Remove attribute',
  classSlots: 'Attributes of the class',
  classSlotsRequired: 'Add at least one definition to review the class.',
  classReview: 'Review class revision',
  classReviewHint:
    'Check the scope, UUID, revision and complete slot set before publishing.',
  classApply: 'Publish class revision',
  classConflict:
    'Master Data reported a revision conflict. The proposed revision was checked by exact read.',
  classMatching: 'Master Data confirms the reviewed class revision.',
  classDifferent:
    'The exact revision contains different details. Open it to review what was published.',
  classUnknown:
    'The reviewed revision could not be confirmed. Checking again only reads this exact revision.',
  classReadDenied:
    'Master Data denied readback. Publication could not be confirmed.',
  classRejected:
    'Master Data rejected the proposal. Check the name, definitions, constraints and translations.',
  classCheckAgain: 'Check exact class revision again',
  classOpenExact: 'Open exact class revision',
  classDraftCleared:
    'The company or your access changed, so the input was cleared.',
  articleClasses: 'Article classes',
  browseArticleClasses: 'Browse article classes',
  classificationIntro: 'Choose a class to see its attributes.',
  classifiedChooseClass: 'Choose a class to find its articles.',
  attributeDefinitions: 'Reusable attribute definitions',
  attributeDefinitionsIntro: 'Attributes that several classes can share.',
  attributeCreate: 'Create a reusable attribute',
  attributeCreateIntro:
    'An attribute describes one property, such as the rated voltage, and can be part of several classes. You check it once more before it is created.',
  attributeCreateSignIn: 'Sign in to create an attribute.',
  attributeDefineRequired:
    'You are not allowed to create classes and attributes in this company.',
  attributeCanonicalName: 'Canonical name',
  attributeLocaleView:
    'Label and synonyms are shown in your language. Switch the language to see the others.',
  attributeLabel: 'Label (optional)',
  attributeSynonyms: 'Synonyms',
  attributeGerman: 'German (DE)',
  attributeEnglish: 'English (EN)',
  attributeUnitHint:
    'Enter an exact unit code already registered in this scope, for example KG. Master Data checks registration when you apply.',
  attributeRangeOptional: 'Allowed range (optional)',
  attributeRangeMin: 'Lower bound',
  attributeRangeMax: 'Upper bound',
  attributeBothBounds: 'Fill in both bounds or neither.',
  attributeIntegerBoundsHint: 'Whole numbers only.',
  attributeDecimalBoundsHint:
    'Numbers from zero, with up to six decimal places.',
  attributeInvertedRange:
    'Master Data rejected the definition: the lower bound must not exceed the upper bound.',
  attributeUnregisteredUnit:
    'Master Data rejected the definition: the unit is not registered in this scope.',
  attributeChoicesHint: 'One value per line, up to 16.',
  attributeSynonymsHint:
    'Optional, one per line, up to four. Synonyms need a label.',
  attributeInvalidUnit:
    'Use 1–16 characters: start with A–Z, then use A–Z, digits or hyphens.',
  attributeInvalidChoices:
    'Enter 1 to 16 different values, one per line, each up to 120 characters.',
  attributeInvalidLabel: 'Enter a label of up to 120 characters.',
  attributeInvalidSynonyms:
    'Enter up to four synonyms, one per line, each different from the label and up to 120 characters long.',
  attributeReview: 'Review definition',
  attributeReviewTitle: 'Reviewed attribute definition',
  attributeReviewHint:
    'Applying creates an immutable definition at this ID. To change it later, create a new definition.',
  attributePayload: 'Technical details',
  attributeApply: 'Apply definition',
  attributeCheck: 'Check exact definition again',
  attributeMatching:
    'Master Data confirms the reviewed definition and its localized values.',
  attributeDifferent:
    'This ID contains a different immutable definition or localized values. Open the recorded definition to inspect it.',
  attributeUnknown:
    'The outcome is unknown. The exact definition and its localized values could not be verified. Checking again only reads.',
  attributeReadDenied:
    'Master Data denied readback. The outcome is unknown. No repeat write was sent.',
  attributeRejected:
    'Master Data rejected the definition. Review the values. For exact decimals, check that the unit is registered in this scope.',
  attributeOpenExact: 'Open exact attribute definition',
  attributeAnother: 'Create another attribute',
  classificationDefinition: 'Attribute',
  classificationDefinitionIntro: 'What values this attribute accepts.',
  classificationAttributeLoaded: 'Attribute definition loaded.',
  classificationRevision: 'Class revision',
  classificationRevisionIntro: 'The attributes of this class and its articles.',
  classificationClassId: 'Class ID',
  classificationAttributeId: 'Attribute ID',
  classificationTermApplied: 'Searched for:',
  classificationSearchPrompt: 'Search by name or synonym.',
  classificationNoTerm: 'Nothing has this name or synonym.',
  classificationUnique: 'One match.',
  classificationAmbiguous: 'Several entries have this name; two are shown.',
  classificationDiscoveryUnavailable:
    'The search did not work. Clear the search text to see the whole list.',
  classificationLocalizedUnavailable:
    'The translated names could not be loaded.',
  classificationCanonicalView: 'Names as recorded, without translations.',
  classificationReadCanonical: 'Show the names as recorded',
  classificationReadLocalized: 'Show translated names',
  classificationInvalidName: 'Enter 1 to 120 characters.',
  classificationEmpty: 'There is nothing here yet.',
  classificationPageLoaded: 'Page loaded.',
  classificationRevisionLoaded: 'Class revision loaded.',
  classificationPartial: 'Some attribute definitions could not be resolved.',
  classificationRetry: 'Retry classification read',
  classificationUnavailable:
    'Classification data is unavailable from Master Data.',
  classificationUnsupported:
    'Master Data does not support the requested classification types or constraints.',
  classificationUnknown: 'This class was not found in this company.',
  classificationDenied: 'Classification access was denied.',
  classificationGrantRequired:
    'You do not have access to article classes in this company.',
  classificationSignIn: 'Sign in to see article classes.',
  classificationInvalidLink: 'This link is not valid.',
  classificationAuthoringInvalidLink: 'This link is not valid.',
  classificationUnknownAttribute: 'This attribute was not found.',
  classificationUnavailableAttribute: 'This attribute could not be loaded.',
  classificationRequired: 'Required',
  classificationOptional: 'Optional',
  classificationRequirement: 'Requirement',
  classificationType: 'Value type',
  classificationText: 'Text',
  classificationInteger: 'Integer',
  classificationDecimal: 'Decimal number',
  classificationEnum: 'Choice',
  classificationBoolean: 'Yes or no',
  classificationMultiSelect: 'Multiple choice',
  classificationChoiceIds: 'Options',
  classificationMaxSelections: 'Maximum selections',
  attributeChoiceIdsHint:
    'One short name per line, up to 16. Use lowercase letters, digits, hyphens and underscores, starting with a letter. It stays the same in every language.',
  attributeMaxSelectionsHint:
    'A number from 1 to 8, at most as many as there are options.',
  classificationTrue: 'Yes',
  classificationFalse: 'No',
  classificationUnit: 'Unit',
  classificationRange: 'Allowed range',
  classificationChoices: 'Allowed values',
  findArticlesByClassification: 'Find articles by classification',
  classifiedIntro:
    'The articles of this class revision. Narrow them down with up to four attributes. Articles without a value for an attribute are left out then.',
  classifiedFilter: 'Filter',
  classifiedAttribute: 'Attribute filter',
  classifiedNoFilter: 'All articles in this revision',
  classifiedChooseAttribute: 'Choose an attribute',
  classifiedValue: 'Exact value',
  classifiedMembershipValue: 'Exact choice ID',
  classifiedMembershipHint:
    'An attribute with several options can only be the only filter.',
  classifiedContains: 'contains',
  classifiedChooseValue: 'Choose a value',
  classifiedHint:
    'Use the exact case and spaces, for example M8 for a thread designation.',
  classifiedApply: 'Apply filters',
  classifiedTextApplied: 'Text from the search:',
  classifiedAdd: 'Add filter',
  classifiedRemove: 'Remove filter',
  classifiedReset: 'Reset filters',
  classifiedScope: 'Applied scope:',
  classifiedFilterApplied: 'Matching all of these filters:',
  classifiedSortHint: 'Sorts the results of a text search.',
  classifiedInterval: 'Match a range (inclusive)',
  classifiedMinimum: 'Minimum',
  classifiedMaximum: 'Maximum',
  classifiedInvalidInterval:
    'Enter both numbers; the minimum must not be higher than the maximum.',
  classifiedTextMembership:
    'An attribute with several options cannot be combined with a text search. Clear the search text or choose another attribute.',
  classifiedTextUnsupported:
    'A text search does not work together with these filters. Clear the search text.',
  classifiedDuplicate: 'Choose a different attribute for each filter.',
  classifiedInvalidValue: 'Enter or choose a valid value.',
  classifiedGrantRequired:
    'You do not have access to the articles of this class.',
  classifiedPageLoaded: 'Article catalog page loaded.',
  classifiedEmpty: 'No articles match these filters.',
  classifiedDenied: 'You do not have access to these articles.',
  classifiedUnavailable: 'The articles could not be loaded.',
  classifiedUnsupported: 'These filters do not work here. Choose others.',
  classifiedIncompatible:
    'This filter does not fit this class. Choose another one.',
  classifiedRetry: 'Load again',
  classifiedFacets: 'Attribute counts',
  classifiedFacetsIntro:
    '{count} Articles of this class revision match the attribute filters.',
  classifiedFacetsPartial:
    'The counts ignore the text search, lifecycle and preferred part.',
  classifiedFacetsLoading: 'Loading attribute counts…',
  classifiedFacetsUnsupported: 'There are no counts for this class.',
  classifiedFacetsDenied: 'You do not have access to the counts.',
  classifiedFacetsUnavailable: 'The counts could not be loaded.',
  classifiedFacetsMembership: 'There are no counts with a “contains” filter.',
  classifiedFacetNoValues: 'No value recorded',
  classifiedFacetRecorded: 'With a value',
  classifiedFacetUnknown: 'Without a value',
  classifiedAssignmentRevision: 'Assignment revision',
  attributesTitle: 'Attributes',
  attributesClass: 'Class',
  attributesEdit: 'Edit attributes',
  attributesSave: 'Save attributes',
  attributesAssign: 'Choose a class',
  attributesNewerClass: 'Class revision',
  attributesChoices: 'Allowed values',
  attributesRequired: 'Enter a value; this attribute is required.',
  assignmentGoal: 'Assign article classification',
  assignmentFindArticle:
    'Find the existing article by article no. or exact name in the Workspace search, then open its details to assign nominal values.',
  assignmentNone: 'This article has no class and no attributes yet.',
  assignmentRevisionMissing: 'This assignment revision was not found.',
  assignmentInvalidLink:
    'This link does not identify a scoped assignment revision.',
  assignmentLink: 'Open exact assignment revision',
  assignmentLatest: 'Back to current assignment',
  assignmentUnknownValue: 'Unknown',
  assignmentKnownNone: 'Known none',
  assignmentRecordSelection: 'Record a known selection',
  assignmentSelectionRequired:
    'Record a known selection for this required slot. Known none is allowed.',
  assignmentSelectionLimit: 'Select no more IDs than this slot allows.',
  assignmentChooseClass: 'Choose a class',
  assignmentNoClasses: 'No eligible class revisions on this page.',
  assignmentDecimalHint:
    'Use up to 18 whole digits and 6 decimal places, without grouping.',
  assignmentInvalid: 'Enter a valid value for this attribute.',
  assignmentTooLarge: 'These values exceed the Master Data request size limit.',
  assignmentBack: 'Back to editing',
  assignmentSaved: 'Attributes saved.',
  assignmentMatching:
    'Master Data has the reviewed values at the exact revision.',
  assignmentDifferent:
    'The exact revision contains different values. Read the current assignment before making another change.',
  assignmentUnconfirmed:
    'The exact revision could not be verified. No repeat write was sent.',
  assignmentConflictUnconfirmed:
    'Master Data reported a conflict, but the exact revision could not be verified. No repeat write was sent.',
  assignmentCheck: 'Check exact revision again',
  assignmentReload: 'Read current assignment',
  assignmentRejected:
    'Master Data rejected this assignment. Review the class and values before applying again.',
  assignmentOutsideBounds:
    'Master Data rejected this assignment: a nominal value is outside the definition bounds.',
  assignmentLimit: 'The current assignment is already at the maximum revision.',
};

export const classificationDe: typeof classificationEn = {
  classCompose: 'Artikelklasse zusammenstellen',
  classComposeNext: 'Nächste Klassenrevision zusammenstellen',
  classComposeIntro:
    'Eine Klasse legt fest, welche Attribute ähnliche Artikel haben. Eine veröffentlichte Revision ändert sich nicht mehr; bestehende Zuordnungen behalten ihre Revision.',
  classSourceRevision: 'Ausgangsrevision öffnen',
  classNoLabelInheritance:
    'Erfasse Bezeichnungen und Synonyme für diese Revision. Frühere Übersetzungen werden nicht übernommen.',
  classReadSourceAgain: 'Ausgangsrevision erneut lesen',
  classFindDefinitions: 'Attribut hinzufügen',
  classFindDefinitionsHint: 'Das Attribut fehlt noch?',
  classNoDefinitions: 'Kein passendes Attribut gefunden.',
  classSelectDefinition: 'Wähle eines dieser Attribute.',
  classDuplicateSlot: 'Dieses Attribut gehört bereits zur Klasse.',
  classSlotLimit: 'Eine Klasse kann höchstens 16 Attribute enthalten.',
  classFindPlaceholder: 'Name oder Synonym',
  classNameHint: 'Was die Artikel gemeinsam haben, zum Beispiel Antriebsmotor.',
  classTranslations: 'Übersetzungen',
  classAddSlot: 'Hinzufügen',
  classSlotAdded: 'Attribut als optional hinzugefügt.',
  classRemoveSlot: 'Attribut entfernen',
  classSlots: 'Attribute der Klasse',
  classSlotsRequired:
    'Füge mindestens ein Attribut hinzu, um die Klasse zu prüfen.',
  classReview: 'Klasse prüfen',
  classReviewHint:
    'Prüfe Name und Attribute vor der Veröffentlichung. Danach ist diese Revision unveränderlich.',
  classApply: 'Klasse veröffentlichen',
  classConflict:
    'Die Klasse wurde inzwischen geändert. Die vorgeschlagene Revision wurde gezielt gelesen.',
  classMatching: 'Die Klasse ist veröffentlicht und bestätigt.',
  classDifferent:
    'Die genaue Revision enthält andere Angaben. Öffne sie, um die veröffentlichten Angaben zu prüfen.',
  classUnknown:
    'Die geprüfte Revision konnte nicht bestätigt werden. Eine erneute Prüfung liest nur diese genaue Revision.',
  classReadDenied:
    'Der Lesezugriff wurde verweigert. Die Veröffentlichung konnte nicht bestätigt werden.',
  classRejected:
    'Der Entwurf wurde abgelehnt. Prüfe Name, Definitionen, Einschränkungen und Übersetzungen.',
  classCheckAgain: 'Genaue Klassenrevision erneut prüfen',
  classOpenExact: 'Genaue Klassenrevision öffnen',
  classDraftCleared:
    'Die Firma oder dein Zugriff hat sich geändert, deshalb wurden die Eingaben verworfen.',
  articleClasses: 'Artikelklassen',
  browseArticleClasses: 'Artikelklassen durchsuchen',
  classificationIntro: 'Wähle eine Klasse, um ihre Attribute zu sehen.',
  classifiedChooseClass: 'Wähle eine Klasse, um ihre Artikel zu finden.',
  attributeDefinitions: 'Wiederverwendbare Attributdefinitionen',
  attributeDefinitionsIntro:
    'Attribute, die mehrere Klassen gemeinsam nutzen können.',
  attributeCreate: 'Wiederverwendbares Attribut anlegen',
  attributeCreateIntro:
    'Ein Attribut beschreibt eine Eigenschaft, zum Beispiel die Nennspannung, und kann zu mehreren Klassen gehören. Vor dem Anlegen prüfst du es noch einmal.',
  attributeCreateSignIn: 'Melde dich an, um ein Attribut anzulegen.',
  attributeDefineRequired:
    'Du darfst in dieser Firma keine Klassen und Attribute anlegen.',
  attributeCanonicalName: 'Name',
  attributeLocaleView:
    'Bezeichnung und Synonyme erscheinen in deiner Sprache. Wechsle die Sprache, um die anderen zu sehen.',
  attributeLabel: 'Bezeichnung (optional)',
  attributeSynonyms: 'Synonyme',
  attributeGerman: 'Deutsch (DE)',
  attributeEnglish: 'Englisch (EN)',
  attributeUnitHint:
    'Gib den exakten Code einer bereits in diesem Bereich registrierten Einheit ein, zum Beispiel KG. Die Stammdaten prüfen die Registrierung beim Übernehmen.',
  attributeRangeOptional: 'Erlaubter Bereich (optional)',
  attributeRangeMin: 'Untergrenze',
  attributeRangeMax: 'Obergrenze',
  attributeBothBounds: 'Fülle beide Grenzen aus oder keine.',
  attributeIntegerBoundsHint: 'Nur ganze Zahlen.',
  attributeDecimalBoundsHint:
    'Zahlen ab null, mit bis zu sechs Nachkommastellen.',
  attributeInvertedRange:
    'Die Definition wurde abgelehnt: Die Untergrenze darf nicht größer als die Obergrenze sein.',
  attributeUnregisteredUnit:
    'Die Definition wurde abgelehnt: Die Einheit ist in diesem Bereich nicht registriert.',
  attributeChoicesHint: 'Ein Wert pro Zeile, höchstens 16.',
  attributeSynonymsHint:
    'Optional, eines pro Zeile, höchstens vier. Synonyme brauchen eine Bezeichnung.',
  attributeInvalidUnit:
    'Verwende 1–16 Zeichen: zuerst A–Z, danach A–Z, Ziffern oder Bindestriche.',
  attributeInvalidChoices:
    'Gib 1 bis 16 verschiedene Werte ein, einen pro Zeile, mit höchstens 120 Zeichen.',
  attributeInvalidLabel: 'Gib eine Bezeichnung mit höchstens 120 Zeichen ein.',
  attributeInvalidSynonyms:
    'Gib bis zu vier Synonyme ein, eines pro Zeile, die von der Bezeichnung abweichen und höchstens 120 Zeichen haben.',
  attributeReview: 'Attribut prüfen',
  attributeReviewTitle: 'Geprüftes Attribut',
  attributeReviewHint:
    'Nach dem Anlegen lässt sich das Attribut nicht mehr ändern. Für eine Änderung legst du ein neues an.',
  attributePayload: 'Technische Angaben',
  attributeApply: 'Attribut anlegen',
  attributeCheck: 'Genaue Definition erneut prüfen',
  attributeMatching: 'Das Attribut ist angelegt und bestätigt.',
  attributeDifferent:
    'Unter dieser ID sind eine andere unveränderliche Definition oder andere lokalisierte Werte gespeichert. Öffne die gespeicherte Definition zur Prüfung.',
  attributeUnknown:
    'Das Ergebnis ist unbekannt. Die genaue Definition und ihre lokalisierten Werte konnten nicht bestätigt werden. Erneutes Prüfen liest nur.',
  attributeReadDenied:
    'Der Kontrollabruf wurde verweigert. Das Ergebnis ist unbekannt. Es wurde kein weiterer Schreibvorgang gesendet.',
  attributeRejected:
    'Die Definition wurde abgelehnt. Prüfe die Werte. Bei exakten Dezimalzahlen muss die Einheit in diesem Bereich registriert sein.',
  attributeOpenExact: 'Genaue Attributdefinition öffnen',
  attributeAnother: 'Weiteres Attribut anlegen',
  classificationDefinition: 'Attribut',
  classificationDefinitionIntro: 'Welche Werte dieses Attribut annimmt.',
  classificationAttributeLoaded: 'Attributdefinition geladen.',
  classificationRevision: 'Klassenrevision',
  classificationRevisionIntro: 'Die Attribute dieser Klasse und ihre Artikel.',
  classificationClassId: 'Klassen-ID',
  classificationAttributeId: 'Attribut-ID',
  classificationTermApplied: 'Gesucht nach:',
  classificationSearchPrompt: 'Suche nach Name oder Synonym.',
  classificationNoTerm: 'Nichts hat diesen Namen oder dieses Synonym.',
  classificationUnique: 'Ein Treffer.',
  classificationAmbiguous:
    'Mehrere Einträge heißen so; zwei davon werden angezeigt.',
  classificationDiscoveryUnavailable:
    'Die Suche hat nicht funktioniert. Leere den Suchtext, um die ganze Liste zu sehen.',
  classificationLocalizedUnavailable:
    'Die übersetzten Namen konnten nicht geladen werden.',
  classificationCanonicalView: 'Namen wie erfasst, ohne Übersetzung.',
  classificationReadCanonical: 'Namen wie erfasst anzeigen',
  classificationReadLocalized: 'Übersetzte Namen anzeigen',
  classificationInvalidName: 'Gib 1 bis 120 Zeichen ein.',
  classificationEmpty: 'Hier gibt es noch nichts.',
  classificationPageLoaded: 'Seite geladen.',
  classificationRevisionLoaded: 'Klassenrevision geladen.',
  classificationPartial:
    'Einige Attributdefinitionen konnten nicht aufgelöst werden.',
  classificationRetry: 'Klassifikationsdaten erneut abrufen',
  classificationUnavailable:
    'Die Klassifikationsdaten sind bei den Stammdaten nicht verfügbar.',
  classificationUnsupported:
    'Die Stammdaten unterstützen die angeforderten Klassifikationstypen oder Einschränkungen nicht.',
  classificationUnknown: 'Diese Klasse wurde in dieser Firma nicht gefunden.',
  classificationDenied:
    'Der Zugriff auf Klassifikationsdaten wurde verweigert.',
  classificationGrantRequired:
    'Du hast in dieser Firma keinen Zugriff auf Artikelklassen.',
  classificationSignIn: 'Melde dich an, um Artikelklassen zu sehen.',
  classificationInvalidLink: 'Dieser Link ist ungültig.',
  classificationAuthoringInvalidLink: 'Dieser Link ist ungültig.',
  classificationUnknownAttribute: 'Dieses Attribut wurde nicht gefunden.',
  classificationUnavailableAttribute:
    'Dieses Attribut konnte nicht geladen werden.',
  classificationRequired: 'Pflichtattribut',
  classificationOptional: 'Optional',
  classificationRequirement: 'Verbindlichkeit',
  classificationType: 'Werttyp',
  classificationText: 'Text',
  classificationInteger: 'Ganzzahl',
  classificationDecimal: 'Dezimalzahl',
  classificationEnum: 'Auswahl',
  classificationBoolean: 'Ja oder nein',
  classificationMultiSelect: 'Mehrfachauswahl',
  classificationChoiceIds: 'Auswahlmöglichkeiten',
  classificationMaxSelections: 'Maximale Anzahl ausgewählter Werte',
  attributeChoiceIdsHint:
    'Ein Kurzname pro Zeile, höchstens 16. Verwende Kleinbuchstaben ohne Umlaute, Ziffern, Bindestriche und Unterstriche, beginnend mit einem Buchstaben. Er bleibt in jeder Sprache gleich.',
  attributeMaxSelectionsHint:
    'Eine Zahl von 1 bis 8, höchstens so viele wie Auswahlmöglichkeiten.',
  classificationTrue: 'Ja',
  classificationFalse: 'Nein',
  classificationUnit: 'Einheit',
  classificationRange: 'Erlaubter Bereich',
  classificationChoices: 'Zulässige Werte',
  findArticlesByClassification: 'Artikel nach Klassifikation finden',
  classifiedIntro:
    'Die Artikel dieser Klassenrevision. Grenze sie mit bis zu vier Attributen ein. Artikel ohne Wert für ein Attribut fehlen dann.',
  classifiedFilter: 'Filter',
  classifiedAttribute: 'Attributfilter',
  classifiedNoFilter: 'Alle Artikel dieser Revision',
  classifiedChooseAttribute: 'Attribut auswählen',
  classifiedValue: 'Exakter Wert',
  classifiedMembershipValue: 'Exakte Auswahl-ID',
  classifiedMembershipHint:
    'Ein Attribut mit Mehrfachauswahl kann nur allein als Filter dienen.',
  classifiedContains: 'enthält',
  classifiedChooseValue: 'Wert auswählen',
  classifiedHint:
    'Beachte Groß- und Kleinschreibung und Leerzeichen, zum Beispiel M8 für eine Gewindebezeichnung.',
  classifiedApply: 'Filter anwenden',
  classifiedTextApplied: 'Text aus der Suche:',
  classifiedAdd: 'Filter hinzufügen',
  classifiedRemove: 'Filter entfernen',
  classifiedReset: 'Filter zurücksetzen',
  classifiedScope: 'Angewendeter Bereich:',
  classifiedFilterApplied: 'Alle folgenden Filter müssen übereinstimmen:',
  classifiedSortHint: 'Sortiert die Treffer einer Textsuche.',
  classifiedInterval: 'Bereich einschließlich der Grenzen',
  classifiedMinimum: 'Minimum',
  classifiedMaximum: 'Maximum',
  classifiedInvalidInterval:
    'Gib beide Zahlen ein; das Minimum darf nicht über dem Maximum liegen.',
  classifiedTextMembership:
    'Ein Attribut mit Mehrfachauswahl lässt sich nicht mit einer Textsuche verbinden. Leere den Suchtext oder wähle ein anderes Attribut.',
  classifiedTextUnsupported:
    'Eine Textsuche funktioniert nicht zusammen mit diesen Filtern. Leere den Suchtext.',
  classifiedDuplicate: 'Wähle für jeden Filter ein anderes Attribut.',
  classifiedInvalidValue: 'Gib einen gültigen Wert ein oder wähle ihn aus.',
  classifiedGrantRequired:
    'Du hast keinen Zugriff auf die Artikel dieser Klasse.',
  classifiedPageLoaded: 'Artikelkatalogseite geladen.',
  classifiedEmpty: 'Keine Artikel passen zu diesen Filtern.',
  classifiedDenied: 'Du hast keinen Zugriff auf diese Artikel.',
  classifiedUnavailable: 'Die Artikel konnten nicht geladen werden.',
  classifiedUnsupported: 'Diese Filter funktionieren hier nicht. Wähle andere.',
  classifiedIncompatible:
    'Dieser Filter passt nicht zu dieser Klasse. Wähle einen anderen.',
  classifiedRetry: 'Erneut laden',
  classifiedFacets: 'Merkmalszählung',
  classifiedFacetsIntro:
    '{count} Artikel dieser Klassenrevision erfüllen die Merkmalsfilter.',
  classifiedFacetsPartial:
    'Die Zählung berücksichtigt Textsuche, Lebenszyklus und Vorzugsteil nicht.',
  classifiedFacetsLoading: 'Merkmalszählung wird geladen …',
  classifiedFacetsUnsupported: 'Für diese Klasse gibt es keine Zählung.',
  classifiedFacetsDenied: 'Du hast keinen Zugriff auf die Zählung.',
  classifiedFacetsUnavailable: 'Die Zählung konnte nicht geladen werden.',
  classifiedFacetsMembership:
    'Mit einem „enthält“-Filter gibt es keine Zählung.',
  classifiedFacetNoValues: 'Kein Wert erfasst',
  classifiedFacetRecorded: 'Mit Wert',
  classifiedFacetUnknown: 'Ohne Wert',
  classifiedAssignmentRevision: 'Zuordnungsrevision',
  attributesTitle: 'Merkmale',
  attributesClass: 'Klasse',
  attributesEdit: 'Merkmale bearbeiten',
  attributesSave: 'Merkmale speichern',
  attributesAssign: 'Klasse zuordnen',
  attributesNewerClass: 'Fassung der Klasse',
  attributesChoices: 'Erlaubte Werte',
  attributesRequired: 'Gib einen Wert ein, dieses Merkmal ist Pflicht.',
  assignmentGoal: 'Artikelklassifikation zuordnen',
  assignmentFindArticle:
    'Suche in der Arbeitsbereichssuche nach Artikelnummer oder genauem Namen. Öffne dann die Artikeldetails, um Nennwerte zuzuordnen.',
  assignmentNone: 'Der Artikel hat noch keine Klasse und keine Merkmale.',
  assignmentRevisionMissing: 'Diese Zuordnungsrevision wurde nicht gefunden.',
  assignmentInvalidLink:
    'Dieser Link bezeichnet keine Zuordnungsrevision mit zugehörigem Bereich.',
  assignmentLink: 'Genaue Zuordnungsrevision öffnen',
  assignmentLatest: 'Zurück zur aktuellen Zuordnung',
  assignmentUnknownValue: 'Unbekannt',
  assignmentKnownNone: 'Nachweislich keine Auswahl',
  assignmentRecordSelection: 'Bekannte Auswahl erfassen',
  assignmentSelectionRequired:
    'Erfasse eine bekannte Auswahl für dieses Pflichtattribut. Eine ausdrücklich leere Auswahl ist zulässig.',
  assignmentSelectionLimit:
    'Wähle höchstens so viele IDs aus, wie für dieses Attribut zulässig sind.',
  assignmentChooseClass: 'Klasse wählen',
  assignmentNoClasses:
    'Auf dieser Seite gibt es keine passenden Klassenrevisionen.',
  assignmentDecimalHint:
    'Verwende bis zu 18 Vorkomma- und 6 Nachkommastellen ohne Gruppierung.',
  assignmentInvalid: 'Gib einen gültigen Wert für dieses Attribut ein.',
  assignmentTooLarge:
    'Diese Werte überschreiten die zulässige Anfragegröße der Stammdaten.',
  assignmentBack: 'Zurück zur Bearbeitung',
  assignmentSaved: 'Merkmale gespeichert.',
  assignmentMatching:
    'Die Stammdaten enthalten die geprüften Werte in der genauen Revision.',
  assignmentDifferent:
    'Die genaue Revision enthält andere Werte. Rufe die aktuelle Zuordnung vor einer weiteren Änderung ab.',
  assignmentUnconfirmed:
    'Die genaue Revision konnte nicht bestätigt werden. Es wurde kein weiterer Schreibvorgang gesendet.',
  assignmentConflictUnconfirmed:
    'Die Stammdaten haben einen Konflikt gemeldet, aber die genaue Revision konnte nicht bestätigt werden. Es wurde kein weiterer Schreibvorgang gesendet.',
  assignmentCheck: 'Genaue Revision erneut prüfen',
  assignmentReload: 'Aktuelle Zuordnung abrufen',
  assignmentRejected:
    'Die Zuordnung wurde abgelehnt. Prüfe Klasse und Werte vor dem erneuten Übernehmen.',
  assignmentOutsideBounds:
    'Die Zuordnung wurde abgelehnt: Ein Nennwert liegt außerhalb der Grenzen der Definition.',
  assignmentLimit:
    'Die aktuelle Zuordnung hat bereits die höchste Revisionsnummer.',
};
