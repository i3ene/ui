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
  classComposeNext: 'Next revision of the article class',
  classComposeIntro:
    'A class says which attributes similar articles have. Once published, a revision never changes; existing article assignments keep their revision.',
  classSourceRevision: 'Open the revision it is based on',
  classNoLabelInheritance:
    'Enter the labels and synonyms for this revision. Earlier translations do not carry over.',
  classReadSourceAgain: 'Load the class again',
  classFindDefinitions: 'Add an attribute',
  classFindDefinitionsHint: 'Is the attribute missing?',
  classNoDefinitions: 'No matching attribute found.',
  classSelectDefinition: 'Choose an attribute by its label and ID.',
  classDuplicateSlot: 'This attribute is already part of the class.',
  classSlotLimit: 'A class can have at most 16 attributes.',
  classFindPlaceholder: 'Name or synonym',
  classNameHint: 'What the articles have in common, for example Drive motor.',
  classTranslations: 'Translations',
  classAddSlot: 'Add',
  classSlotAdded: 'Attribute added as optional.',
  classRemoveSlot: 'Remove attribute',
  classSlots: 'Attributes of the class',
  classSlotsRequired: 'Add at least one attribute to review the class.',
  classReview: 'Review class',
  classReviewHint:
    'Check the name and attributes before publishing. Afterwards this revision cannot be changed.',
  classApply: 'Publish class',
  classConflict: 'The class was changed in the meantime.',
  classMatching: 'The class is published.',
  classDifferent:
    'This revision was published with other details. Open it to see them.',
  classUnknown:
    'It is not certain that the class was published. Check again; nothing is published twice.',
  classReadDenied:
    'You may not read the class, so it is not certain that it was published.',
  classRejected:
    'The class was not accepted. Check the name, attributes and translations.',
  classCheckAgain: 'Check again',
  classOpenExact: 'Open class',
  classDraftCleared:
    'The company or your access changed. The draft was cleared.',
  articleClasses: 'Article classes',
  browseArticleClasses: 'Browse article classes',
  classificationIntro: 'Choose a class to see its attributes.',
  classifiedChooseClass: 'Choose a class to find its articles.',
  attributeDefinitions: 'Reusable attributes',
  attributeDefinitionsIntro: 'Attributes that several classes can use.',
  attributeCreate: 'Create a reusable attribute',
  attributeCreateIntro:
    'An attribute describes one property, such as the rated voltage, and can be part of several classes. You check it once more before it is created.',
  attributeCreateSignIn: 'Sign in to create an attribute.',
  attributeDefineRequired:
    'You do not have permission to create attributes in this company.',
  attributeCanonicalName: 'Name',
  attributeLocaleView:
    'The label and synonyms are shown in your language. Change the language to see the others.',
  attributeLabel: 'Label (optional)',
  attributeSynonyms: 'Synonyms',
  attributeGerman: 'German (DE)',
  attributeEnglish: 'English (EN)',
  attributeUnitHint:
    'Enter the code of a unit that exists in this company, for example KG.',
  attributeRangeOptional: 'Limits (optional)',
  attributeRangeMin: 'Lower limit',
  attributeRangeMax: 'Upper limit',
  attributeBothBounds: 'Enter both limits or leave both empty for none.',
  attributeIntegerBoundsHint:
    'Use whole numbers from −2147483648 to 2147483647.',
  attributeDecimalBoundsHint:
    'Use values of 0 or more in the attribute’s unit, with up to 18 whole digits and 6 decimal places, without thousands separators.',
  attributeInvertedRange:
    'The attribute was not accepted: the lower limit must not exceed the upper limit.',
  attributeUnregisteredUnit:
    'The attribute was not accepted: this unit does not exist in this company.',
  attributeChoicesHint: 'Enter 1–16 distinct values, one per line.',
  attributeSynonymsHint:
    'Optional: up to four distinct synonyms, one per line. A label is required if you enter synonyms.',
  attributeInvalidUnit:
    'Use 1–16 characters: start with A–Z, then use A–Z, digits or hyphens.',
  attributeInvalidChoices:
    'Enter 1–16 different values, one per line, each with up to 120 characters.',
  attributeInvalidLabel: 'Enter a label with up to 120 characters.',
  attributeInvalidSynonyms:
    'Enter up to four different synonyms that differ from the label, one per line, each with up to 120 characters.',
  attributeReview: 'Review attribute',
  attributeReviewTitle: 'Reviewed attribute',
  attributeReviewHint:
    'Once created, the attribute cannot be changed. For a change you create a new one.',
  attributePayload: 'Technical details',
  attributeApply: 'Create attribute',
  attributeCheck: 'Check again',
  attributeMatching: 'The attribute is created.',
  attributeDifferent:
    'This ID already belongs to another attribute. Open it to see it.',
  attributeUnknown:
    'It is not certain that the attribute was created. Check again; nothing is created twice.',
  attributeReadDenied:
    'You may not read the attribute, so it is not certain that it was created.',
  attributeRejected:
    'The attribute was not accepted. Check the values. A decimal number needs a unit that exists in this company.',
  attributeOpenExact: 'Open attribute',
  attributeAnother: 'Create another attribute',
  classificationDefinition: 'Attribute',
  classificationDefinitionIntro:
    'The type and the allowed values of this attribute.',
  classificationAttributeLoaded: 'Attribute loaded.',
  classificationRevision: 'Article class',
  classificationRevisionIntro:
    'The attributes that articles of this class have.',
  classificationClassId: 'Class ID',
  classificationAttributeId: 'Attribute ID',
  classificationTermApplied: 'Searched for:',
  classificationSearchPrompt: 'Enter the exact name or a synonym.',
  classificationNoTerm: 'Nothing has exactly this name or synonym.',
  classificationUnique: 'One match. Open it to see it.',
  classificationAmbiguous:
    'Several entries have this name. Two are shown; there may be more. Compare their IDs before you open one.',
  classificationDiscoveryUnavailable:
    'The search is not available. You can still go through the list.',
  classificationLocalizedUnavailable:
    'There are no translated names for this entry.',
  classificationCanonicalView: 'Names as recorded, without translations.',
  classificationReadCanonical: 'Show the names as recorded',
  classificationReadLocalized: 'Show translated names',
  classificationInvalidName: 'Enter up to 120 characters.',
  classificationEmpty: 'No entries match this page and filter.',
  classificationPageLoaded: 'Page loaded.',
  classificationRevisionLoaded: 'Class loaded.',
  classificationPartial: 'Some attributes could not be read.',
  classificationRetry: 'Try again',
  classificationUnavailable:
    'The classes and attributes cannot be read right now.',
  classificationUnsupported:
    'This class uses a kind of attribute that cannot be shown.',
  classificationUnknown: 'This class was not found in this company.',
  classificationDenied: 'You may not see classes and attributes.',
  classificationGrantRequired:
    'You do not have permission to see classes and attributes in this company.',
  classificationSignIn: 'Sign in to see classes and attributes.',
  classificationInvalidLink: 'This link does not lead to a class or attribute.',
  classificationAuthoringInvalidLink: 'This link does not work.',
  classificationUnknownAttribute: 'Attribute not found in this company.',
  classificationUnavailableAttribute: 'Attribute cannot be read right now.',
  classificationRequired: 'Required',
  classificationOptional: 'Optional',
  classificationRequirement: 'Required or optional',
  classificationType: 'Value type',
  classificationText: 'Text',
  classificationInteger: 'Integer',
  classificationDecimal: 'Decimal number',
  classificationEnum: 'List of choices',
  classificationBoolean: 'Yes/No',
  classificationMultiSelect: 'Multiple choice',
  classificationChoiceIds: 'Allowed choice IDs',
  classificationMaxSelections: 'Most choices per article',
  attributeChoiceIdsHint:
    'Enter 1–16 different IDs, one per line: a lowercase letter first, then lowercase letters, digits, hyphens or underscores, up to 32 characters. IDs stay the same in every language.',
  attributeMaxSelectionsHint:
    'Enter a whole number from 1 to 8, no greater than the number of allowed IDs.',
  classificationTrue: 'Yes',
  classificationFalse: 'No',
  classificationUnit: 'Unit',
  classificationRange: 'Limits',
  classificationChoices: 'Allowed values',
  findArticlesByClassification: 'Find articles by classification',
  classifiedIntro:
    'The articles of this class. Narrow them down with up to four attributes. Articles without a value for an attribute are left out then.',
  classifiedFilter: 'Filter',
  classifiedAttribute: 'Attribute filter',
  classifiedNoFilter: 'All articles of this class',
  classifiedChooseAttribute: 'Choose an attribute',
  classifiedValue: 'Exact value',
  classifiedMembershipValue: 'Choice ID',
  classifiedMembershipHint:
    'To filter by a multiple choice, use one choice ID as the only filter.',
  classifiedContains: 'contains',
  classifiedChooseValue: 'Choose a value',
  classifiedHint:
    'Upper and lower case and spaces count, for example M8 for a thread.',
  classifiedApply: 'Apply filters',
  classifiedTextApplied: 'Text from the search:',
  classifiedAdd: 'Add filter',
  classifiedRemove: 'Remove filter',
  classifiedReset: 'Reset filters',
  classifiedScope: 'Company:',
  classifiedFilterApplied: 'Matching all of these filters:',
  classifiedSortHint: 'Sorts the results of a text search.',
  classifiedInterval: 'From … to',
  classifiedMinimum: 'Minimum',
  classifiedMaximum: 'Maximum',
  classifiedInvalidInterval:
    'Enter both limits in the attribute’s unit. The minimum must not be above the maximum.',
  classifiedTextMembership:
    'A multiple choice can only be filtered without a text search. Clear the search text or choose another attribute.',
  classifiedTextUnsupported:
    'A text search does not work together with these filters. Clear the text to use the filters alone.',
  classifiedDuplicate: 'Choose a different attribute for each filter.',
  classifiedInvalidValue: 'Enter or choose a valid value for this attribute.',
  classifiedGrantRequired:
    'To find articles by class you also need permission to see articles in this company.',
  classifiedPageLoaded: 'Articles loaded.',
  classifiedEmpty: 'No articles match this page and filter.',
  classifiedDenied: 'You may not see articles.',
  classifiedUnavailable: 'The articles cannot be read right now.',
  classifiedUnsupported: 'These filters do not work here.',
  classifiedIncompatible:
    'This attribute or value does not fit the class. Choose another filter.',
  classifiedRetry: 'Load the articles again',
  classifiedFacets: 'Attribute counts',
  classifiedFacetsIntro:
    '{count} articles of this class match the attribute filters.',
  classifiedFacetsPartial:
    'Text search and catalog filters are not part of these counts.',
  classifiedFacetsLoading: 'Loading attribute counts…',
  classifiedFacetsUnsupported: 'There are no attribute counts for this class.',
  classifiedFacetsDenied: 'You may not see the attribute counts.',
  classifiedFacetsUnavailable: 'Attribute counts are unavailable.',
  classifiedFacetsMembership:
    'Attribute counts are not available with a contains filter.',
  classifiedFacetNoValues: 'No value recorded',
  classifiedFacetRecorded: 'With a value',
  classifiedFacetUnknown: 'Without a value',
  classifiedAssignmentRevision: 'Version of the attributes',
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
  assignmentRevisionMissing: 'This version of the attributes was not found.',
  assignmentInvalidLink: 'This link does not lead to attributes of an article.',
  assignmentLink: 'Open this version',
  assignmentLatest: 'Back to the current attributes',
  assignmentUnknownValue: 'Unknown',
  assignmentKnownNone: 'None',
  assignmentRecordSelection: 'The choice is known',
  assignmentSelectionRequired:
    'This attribute is required. Tick what applies, or leave everything empty for none.',
  assignmentSelectionLimit: 'Choose no more than this attribute allows.',
  assignmentChooseClass: 'Choose a class',
  assignmentNoClasses: 'There are no matching classes on this page.',
  assignmentDecimalHint:
    'Up to 18 whole digits and 6 decimal places, without thousands separators.',
  assignmentInvalid: 'Enter a valid value for this attribute.',
  assignmentTooLarge: 'These are too many values to save at once.',
  assignmentBack: 'Back to editing',
  assignmentSaved: 'Attributes saved.',
  assignmentMatching: 'The attributes are saved.',
  assignmentDifferent:
    'Other values were saved in the meantime. Load the current attributes before you change them again.',
  assignmentUnconfirmed:
    'It is not certain that the attributes were saved. Check again; nothing is saved twice.',
  assignmentConflictUnconfirmed:
    'Someone else changed the attributes in the meantime, and it is not certain what was saved. Check again.',
  assignmentCheck: 'Check again',
  assignmentReload: 'Load the current attributes',
  assignmentRejected:
    'The attributes were not accepted. Check the class and the values.',
  assignmentOutsideBounds:
    'The attributes were not accepted: a value is outside the limits of its attribute.',
  assignmentLimit:
    'The attributes of this article cannot be changed any more often.',
};

export const classificationDe: typeof classificationEn = {
  classCompose: 'Artikelklasse zusammenstellen',
  classComposeNext: 'Nächste Revision der Artikelklasse',
  classComposeIntro:
    'Eine Klasse legt fest, welche Attribute ähnliche Artikel haben. Eine veröffentlichte Revision ändert sich nicht mehr; bestehende Zuordnungen behalten ihre Revision.',
  classSourceRevision: 'Zugrunde liegende Revision öffnen',
  classNoLabelInheritance:
    'Erfasse Bezeichnungen und Synonyme für diese Revision. Frühere Übersetzungen werden nicht übernommen.',
  classReadSourceAgain: 'Klasse erneut laden',
  classFindDefinitions: 'Attribut hinzufügen',
  classFindDefinitionsHint: 'Das Attribut fehlt noch?',
  classNoDefinitions: 'Kein passendes Attribut gefunden.',
  classSelectDefinition:
    'Wähle ein Attribut anhand von Bezeichnung und ID aus.',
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
    'Prüfe Name und Attribute vor der Veröffentlichung. Danach lässt sich diese Revision nicht mehr ändern.',
  classApply: 'Klasse veröffentlichen',
  classConflict: 'Die Klasse wurde inzwischen geändert.',
  classMatching: 'Die Klasse ist veröffentlicht.',
  classDifferent:
    'Diese Revision wurde mit anderen Angaben veröffentlicht. Öffne sie, um sie anzusehen.',
  classUnknown:
    'Es ist nicht sicher, ob die Klasse veröffentlicht wurde. Prüfe es erneut; nichts wird doppelt veröffentlicht.',
  classReadDenied:
    'Du darfst die Klasse nicht lesen. Es ist deshalb nicht sicher, ob sie veröffentlicht wurde.',
  classRejected:
    'Die Klasse wurde nicht angenommen. Prüfe Name, Attribute und Übersetzungen.',
  classCheckAgain: 'Erneut prüfen',
  classOpenExact: 'Klasse öffnen',
  classDraftCleared:
    'Die Firma oder dein Zugriff hat sich geändert. Der Entwurf wurde verworfen.',
  articleClasses: 'Artikelklassen',
  browseArticleClasses: 'Artikelklassen durchsuchen',
  classificationIntro: 'Wähle eine Klasse aus, um ihre Attribute zu sehen.',
  classifiedChooseClass: 'Wähle eine Klasse, um ihre Artikel zu finden.',
  attributeDefinitions: 'Wiederverwendbare Attribute',
  attributeDefinitionsIntro: 'Attribute, die mehrere Klassen verwenden können.',
  attributeCreate: 'Wiederverwendbares Attribut anlegen',
  attributeCreateIntro:
    'Ein Attribut beschreibt eine Eigenschaft, zum Beispiel die Nennspannung, und kann zu mehreren Klassen gehören. Vor dem Anlegen prüfst du es noch einmal.',
  attributeCreateSignIn: 'Melde dich an, um ein Attribut anzulegen.',
  attributeDefineRequired:
    'Dir fehlt in dieser Firma die Berechtigung, Attribute anzulegen.',
  attributeCanonicalName: 'Name',
  attributeLocaleView:
    'Bezeichnung und Synonyme werden in deiner Sprache angezeigt. Wechsle die Sprache, um die anderen zu sehen.',
  attributeLabel: 'Bezeichnung (optional)',
  attributeSynonyms: 'Synonyme',
  attributeGerman: 'Deutsch (DE)',
  attributeEnglish: 'Englisch (EN)',
  attributeUnitHint:
    'Gib den Code einer Einheit ein, die es in dieser Firma gibt, zum Beispiel KG.',
  attributeRangeOptional: 'Grenzen (optional)',
  attributeRangeMin: 'Untergrenze',
  attributeRangeMax: 'Obergrenze',
  attributeBothBounds:
    'Gib beide Grenzen ein oder lass beide Felder leer, wenn keine Grenzen gelten sollen.',
  attributeIntegerBoundsHint:
    'Verwende ganze Zahlen von −2147483648 bis 2147483647.',
  attributeDecimalBoundsHint:
    'Verwende Werte ab 0 in der Einheit des Attributs, mit bis zu 18 Vorkommastellen und 6 Nachkommastellen, ohne Tausendertrennzeichen.',
  attributeInvertedRange:
    'Das Attribut wurde nicht angenommen: Die Untergrenze darf nicht größer als die Obergrenze sein.',
  attributeUnregisteredUnit:
    'Das Attribut wurde nicht angenommen: Diese Einheit gibt es in dieser Firma nicht.',
  attributeChoicesHint: 'Gib 1–16 unterschiedliche Werte ein, einen pro Zeile.',
  attributeSynonymsHint:
    'Optional: bis zu vier unterschiedliche Synonyme, eines pro Zeile. Wenn du Synonyme eingibst, ist eine Bezeichnung erforderlich.',
  attributeInvalidUnit:
    'Verwende 1–16 Zeichen: zuerst A–Z, danach A–Z, Ziffern oder Bindestriche.',
  attributeInvalidChoices:
    'Gib 1–16 unterschiedliche Werte ein, einen pro Zeile mit bis zu 120 Zeichen.',
  attributeInvalidLabel: 'Gib eine Bezeichnung mit bis zu 120 Zeichen ein.',
  attributeInvalidSynonyms:
    'Gib bis zu vier unterschiedliche Synonyme an, die von der Bezeichnung abweichen, eines pro Zeile mit bis zu 120 Zeichen.',
  attributeReview: 'Attribut prüfen',
  attributeReviewTitle: 'Geprüftes Attribut',
  attributeReviewHint:
    'Nach dem Anlegen lässt sich das Attribut nicht mehr ändern. Für eine Änderung legst du ein neues an.',
  attributePayload: 'Technische Angaben',
  attributeApply: 'Attribut anlegen',
  attributeCheck: 'Erneut prüfen',
  attributeMatching: 'Das Attribut ist angelegt.',
  attributeDifferent:
    'Diese ID gehört bereits zu einem anderen Attribut. Öffne es, um es anzusehen.',
  attributeUnknown:
    'Es ist nicht sicher, ob das Attribut angelegt wurde. Prüfe es erneut; nichts wird doppelt angelegt.',
  attributeReadDenied:
    'Du darfst das Attribut nicht lesen. Es ist deshalb nicht sicher, ob es angelegt wurde.',
  attributeRejected:
    'Das Attribut wurde nicht angenommen. Prüfe die Werte. Eine Dezimalzahl braucht eine Einheit, die es in dieser Firma gibt.',
  attributeOpenExact: 'Attribut öffnen',
  attributeAnother: 'Weiteres Attribut anlegen',
  classificationDefinition: 'Attribut',
  classificationDefinitionIntro:
    'Der Werttyp und die zulässigen Werte dieses Attributs.',
  classificationAttributeLoaded: 'Attribut geladen.',
  classificationRevision: 'Artikelklasse',
  classificationRevisionIntro:
    'Die Attribute, die Artikel dieser Klasse haben.',
  classificationClassId: 'Klassen-ID',
  classificationAttributeId: 'Attribut-ID',
  classificationTermApplied: 'Gesucht nach:',
  classificationSearchPrompt: 'Gib den genauen Namen oder ein Synonym ein.',
  classificationNoTerm:
    'Kein Eintrag hat genau diesen Namen oder dieses Synonym.',
  classificationUnique: 'Ein Treffer. Öffne ihn, um ihn anzusehen.',
  classificationAmbiguous:
    'Mehrere Einträge haben diesen Namen. Zwei werden angezeigt, es kann weitere geben. Vergleiche die IDs, bevor du einen öffnest.',
  classificationDiscoveryUnavailable:
    'Die Suche ist nicht verfügbar. Du kannst aber die Liste durchgehen.',
  classificationLocalizedUnavailable:
    'Für diesen Eintrag gibt es keine übersetzten Namen.',
  classificationCanonicalView: 'Namen wie erfasst, ohne Übersetzung.',
  classificationReadCanonical: 'Namen wie erfasst anzeigen',
  classificationReadLocalized: 'Übersetzte Namen anzeigen',
  classificationInvalidName: 'Gib bis zu 120 Zeichen ein.',
  classificationEmpty:
    'Für diese Seite und diesen Filter gibt es keine Einträge.',
  classificationPageLoaded: 'Seite geladen.',
  classificationRevisionLoaded: 'Klasse geladen.',
  classificationPartial: 'Einige Attribute konnten nicht gelesen werden.',
  classificationRetry: 'Erneut versuchen',
  classificationUnavailable:
    'Klassen und Attribute lassen sich gerade nicht lesen.',
  classificationUnsupported:
    'Diese Klasse verwendet eine Art von Attribut, die sich nicht anzeigen lässt.',
  classificationUnknown: 'Diese Klasse wurde in dieser Firma nicht gefunden.',
  classificationDenied: 'Du darfst Klassen und Attribute nicht sehen.',
  classificationGrantRequired:
    'Dir fehlt in dieser Firma die Berechtigung, Klassen und Attribute zu sehen.',
  classificationSignIn: 'Melde dich an, um Klassen und Attribute zu sehen.',
  classificationInvalidLink:
    'Dieser Link führt zu keiner Klasse und keinem Attribut.',
  classificationAuthoringInvalidLink: 'Dieser Link funktioniert nicht.',
  classificationUnknownAttribute: 'Attribut in dieser Firma nicht gefunden.',
  classificationUnavailableAttribute:
    'Das Attribut lässt sich gerade nicht lesen.',
  classificationRequired: 'Pflichtattribut',
  classificationOptional: 'Optional',
  classificationRequirement: 'Pflicht oder optional',
  classificationType: 'Werttyp',
  classificationText: 'Text',
  classificationInteger: 'Ganzzahl',
  classificationDecimal: 'Dezimalzahl',
  classificationEnum: 'Auswahlliste',
  classificationBoolean: 'Ja/Nein',
  classificationMultiSelect: 'Mehrfachauswahl',
  classificationChoiceIds: 'Zulässige Auswahl-IDs',
  classificationMaxSelections: 'Höchstens auswählbar',
  attributeChoiceIdsHint:
    'Gib 1–16 unterschiedliche IDs ein, eine pro Zeile: zuerst ein Kleinbuchstabe, danach Kleinbuchstaben, Ziffern, Bindestriche oder Unterstriche, bis zu 32 Zeichen. IDs bleiben in allen Sprachen gleich.',
  attributeMaxSelectionsHint:
    'Gib eine ganze Zahl von 1 bis 8 ein, höchstens so viele wie zulässige IDs.',
  classificationTrue: 'Ja',
  classificationFalse: 'Nein',
  classificationUnit: 'Einheit',
  classificationRange: 'Grenzen',
  classificationChoices: 'Zulässige Werte',
  findArticlesByClassification: 'Artikel nach Klassifikation finden',
  classifiedIntro:
    'Die Artikel dieser Klasse. Grenze sie mit bis zu vier Attributen ein. Artikel ohne Wert für ein Attribut fehlen dann.',
  classifiedFilter: 'Filter',
  classifiedAttribute: 'Attributfilter',
  classifiedNoFilter: 'Alle Artikel dieser Klasse',
  classifiedChooseAttribute: 'Attribut auswählen',
  classifiedValue: 'Exakter Wert',
  classifiedMembershipValue: 'Auswahl-ID',
  classifiedMembershipHint:
    'Für eine Mehrfachauswahl ist nur eine Auswahl-ID als einziger Filter zulässig.',
  classifiedContains: 'enthält',
  classifiedChooseValue: 'Wert auswählen',
  classifiedHint:
    'Groß- und Kleinschreibung und Leerzeichen zählen, zum Beispiel M8 für ein Gewinde.',
  classifiedApply: 'Filter anwenden',
  classifiedTextApplied: 'Text aus der Suche:',
  classifiedAdd: 'Filter hinzufügen',
  classifiedRemove: 'Filter entfernen',
  classifiedReset: 'Filter zurücksetzen',
  classifiedScope: 'Firma:',
  classifiedFilterApplied: 'Alle folgenden Filter müssen übereinstimmen:',
  classifiedSortHint: 'Sortiert die Treffer einer Textsuche.',
  classifiedInterval: 'Von … bis',
  classifiedMinimum: 'Minimum',
  classifiedMaximum: 'Maximum',
  classifiedInvalidInterval:
    'Gib beide Grenzen in der Einheit des Attributs ein. Das Minimum darf nicht über dem Maximum liegen.',
  classifiedTextMembership:
    'Eine Mehrfachauswahl lässt sich nur ohne Textsuche filtern. Lösche den Suchtext oder wähle ein anderes Attribut.',
  classifiedTextUnsupported:
    'Eine Textsuche geht nicht zusammen mit diesen Filtern. Lösche den Suchtext, um nur zu filtern.',
  classifiedDuplicate: 'Wähle für jeden Filter ein anderes Attribut.',
  classifiedInvalidValue:
    'Gib einen gültigen Wert für dieses Attribut ein oder wähle ihn aus.',
  classifiedGrantRequired:
    'Um Artikel nach Klasse zu finden, brauchst du in dieser Firma auch die Berechtigung, Artikel zu sehen.',
  classifiedPageLoaded: 'Artikel geladen.',
  classifiedEmpty:
    'Auf dieser Seite gibt es keine Artikel, die dem Filter entsprechen.',
  classifiedDenied: 'Du darfst Artikel nicht sehen.',
  classifiedUnavailable: 'Die Artikel lassen sich gerade nicht lesen.',
  classifiedUnsupported: 'Diese Filter funktionieren hier nicht.',
  classifiedIncompatible:
    'Dieses Attribut oder dieser Wert passt nicht zur Klasse. Wähle einen anderen Filter.',
  classifiedRetry: 'Artikel erneut laden',
  classifiedFacets: 'Merkmalszählung',
  classifiedFacetsIntro:
    '{count} Artikel dieser Klasse erfüllen die Merkmalsfilter.',
  classifiedFacetsPartial:
    'Textsuche und Katalogfilter sind in dieser Zählung nicht enthalten.',
  classifiedFacetsLoading: 'Merkmalszählung wird geladen …',
  classifiedFacetsUnsupported:
    'Für diese Klasse gibt es keine Merkmalszählung.',
  classifiedFacetsDenied: 'Du darfst die Merkmalszählung nicht sehen.',
  classifiedFacetsUnavailable: 'Die Merkmalszählung ist nicht verfügbar.',
  classifiedFacetsMembership:
    'Mit einem Enthält-Filter ist keine Merkmalszählung möglich.',
  classifiedFacetNoValues: 'Kein Wert erfasst',
  classifiedFacetRecorded: 'Mit Wert',
  classifiedFacetUnknown: 'Ohne Wert',
  classifiedAssignmentRevision: 'Fassung der Merkmale',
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
  assignmentRevisionMissing: 'Diese Fassung der Merkmale wurde nicht gefunden.',
  assignmentInvalidLink:
    'Dieser Link führt zu keinen Merkmalen eines Artikels.',
  assignmentLink: 'Diese Fassung öffnen',
  assignmentLatest: 'Zurück zu den aktuellen Merkmalen',
  assignmentUnknownValue: 'Unbekannt',
  assignmentKnownNone: 'Keine',
  assignmentRecordSelection: 'Die Auswahl ist bekannt',
  assignmentSelectionRequired:
    'Dieses Merkmal ist Pflicht. Wähle, was zutrifft, oder lass alles leer für keine.',
  assignmentSelectionLimit:
    'Wähle höchstens so viele, wie dieses Merkmal erlaubt.',
  assignmentChooseClass: 'Klasse wählen',
  assignmentNoClasses: 'Auf dieser Seite gibt es keine passenden Klassen.',
  assignmentDecimalHint:
    'Bis zu 18 Vorkomma- und 6 Nachkommastellen, ohne Tausendertrennzeichen.',
  assignmentInvalid: 'Gib einen gültigen Wert für dieses Attribut ein.',
  assignmentTooLarge:
    'Das sind zu viele Werte, um sie auf einmal zu speichern.',
  assignmentBack: 'Zurück zur Bearbeitung',
  assignmentSaved: 'Merkmale gespeichert.',
  assignmentMatching: 'Die Merkmale sind gespeichert.',
  assignmentDifferent:
    'Inzwischen wurden andere Werte gespeichert. Lade die aktuellen Merkmale, bevor du sie wieder änderst.',
  assignmentUnconfirmed:
    'Es ist nicht sicher, ob die Merkmale gespeichert wurden. Prüfe es erneut; nichts wird doppelt gespeichert.',
  assignmentConflictUnconfirmed:
    'Jemand anders hat die Merkmale inzwischen geändert, und es ist nicht sicher, was gespeichert wurde. Prüfe es erneut.',
  assignmentCheck: 'Erneut prüfen',
  assignmentReload: 'Aktuelle Merkmale laden',
  assignmentRejected:
    'Die Merkmale wurden nicht angenommen. Prüfe Klasse und Werte.',
  assignmentOutsideBounds:
    'Die Merkmale wurden nicht angenommen: Ein Wert liegt außerhalb der Grenzen seines Merkmals.',
  assignmentLimit:
    'Die Merkmale dieses Artikels lassen sich nicht noch öfter ändern.',
};
