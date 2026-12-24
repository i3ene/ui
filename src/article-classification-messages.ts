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
  classNoDefinitions: 'No matching definition in this scope.',
  classSelectDefinition: 'Choose a definition by its label and ID.',
  classDuplicateSlot: 'This definition is already in the class.',
  classSlotLimit: 'A class revision can contain at most 16 slots.',
  classFindPlaceholder: 'Name or synonym',
  classNameHint: 'What the articles have in common, for example Drive motor.',
  classTranslations: 'Translations',
  classAddSlot: 'Add definition',
  classSlotAdded: 'Definition added as optional.',
  classRemoveSlot: 'Remove slot',
  classSlots: 'Class slots',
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
    'The access context changed. The previous draft was cleared.',
  articleClasses: 'Article classes',
  browseArticleClasses: 'Browse article classes',
  classificationIntro:
    'Choose a published class to review its exact revision and typed attribute slots.',
  classifiedChooseClass:
    'Choose a published class revision to find articles currently assigned to it.',
  attributeDefinitions: 'Reusable attribute definitions',
  attributeDefinitionsIntro:
    'Find immutable definitions that published classes can reuse.',
  attributeCreate: 'Create a reusable attribute',
  attributeCreateIntro:
    'An attribute describes one property, such as the rated voltage, and can be part of several classes. You check it once more before it is created.',
  attributeCreateSignIn:
    'Sign in through Workspace access to create an attribute definition.',
  attributeDefineRequired:
    'The selected scope does not grant permission to define classification attributes.',
  attributeCanonicalName: 'Canonical name',
  attributeLocaleView:
    'The label and synonyms are shown in the current Workspace language. Change the Workspace language to see the other locale.',
  attributeLabel: 'Label (optional)',
  attributeSynonyms: 'Synonyms',
  attributeGerman: 'German (DE)',
  attributeEnglish: 'English (EN)',
  attributeUnitHint:
    'Enter an exact unit code already registered in this scope, for example KG. Master Data checks registration when you apply.',
  attributeRangeOptional: 'Inclusive bounds (optional)',
  attributeRangeMin: 'Lower bound',
  attributeRangeMax: 'Upper bound',
  attributeBothBounds: 'Enter both bounds or leave both blank for no range.',
  attributeIntegerBoundsHint:
    'Use whole numbers from −2147483648 to 2147483647.',
  attributeDecimalBoundsHint:
    'Use nonnegative values in the definition’s unit, with up to 18 whole digits and 6 decimal places, without grouping.',
  attributeInvertedRange:
    'Master Data rejected the definition: the lower bound must not exceed the upper bound.',
  attributeUnregisteredUnit:
    'Master Data rejected the definition: the unit is not registered in this scope.',
  attributeChoicesHint: 'Enter 1–16 distinct values, one per line.',
  attributeSynonymsHint:
    'Optional: up to four distinct synonyms, one per line. A label is required if you enter synonyms.',
  attributeInvalidUnit:
    'Use 1–16 characters: start with A–Z, then use A–Z, digits or hyphens.',
  attributeInvalidChoices:
    'Enter 1–16 distinct, nonblank values, with 1–120 characters per line and no control characters.',
  attributeInvalidLabel:
    'Enter a nonblank label with 1–120 characters and no control characters.',
  attributeInvalidSynonyms:
    'Enter up to four distinct, nonblank synonyms different from the label, with 1–120 characters per line and no control characters.',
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
  classificationDefinition: 'Immutable attribute definition',
  classificationDefinitionIntro:
    'Review the value type and allowed values for this definition.',
  classificationAttributeLoaded: 'Attribute definition loaded.',
  classificationRevision: 'Published class revision',
  classificationRevisionIntro:
    'Required and optional slots describe this revision’s nominal specification.',
  classificationClassId: 'Class ID',
  classificationAttributeId: 'Attribute ID',
  classificationTermApplied: 'Searched for:',
  classificationSearchPrompt:
    'Enter an exact term to find candidates in this scope.',
  classificationNoTerm: 'No candidates match this exact term in this scope.',
  classificationUnique:
    'One exact match. Open it to review the saved revision.',
  classificationAmbiguous:
    'The term is ambiguous. Two candidates are shown; more may match. Check their IDs and revisions before opening one.',
  classificationDiscoveryUnavailable:
    'Exact term search is unavailable from Master Data. You can browse canonical names separately.',
  classificationLocalizedUnavailable:
    'The localized read is unavailable for this record.',
  classificationCanonicalView: 'Names as recorded, without translations.',
  classificationReadCanonical: 'Show the names as recorded',
  classificationReadLocalized: 'Show translated names',
  classificationInvalidName:
    'Enter 1–120 characters without control characters.',
  classificationEmpty: 'No entries match this page and filter.',
  classificationPageLoaded: 'Page loaded.',
  classificationRevisionLoaded: 'Class revision loaded.',
  classificationPartial: 'Some attributes of this class could not be loaded.',
  classificationRetry: 'Load again',
  classificationUnavailable: 'The class data could not be loaded.',
  classificationUnsupported:
    'This class contains attributes that cannot be shown here.',
  classificationUnknown:
    'This class revision was not found in the linked scope.',
  classificationDenied: 'You do not have access to article classes.',
  classificationGrantRequired:
    'The selected scope does not grant classification read access.',
  classificationSignIn:
    'Sign in through Workspace access to browse classifications.',
  classificationInvalidLink:
    'This link does not identify an exact classification record in a verified scope.',
  classificationAuthoringInvalidLink:
    'This classification authoring link is invalid.',
  classificationUnknownAttribute: 'Definition not found in this scope.',
  classificationUnavailableAttribute: 'Definition unavailable.',
  classificationRequired: 'Required',
  classificationOptional: 'Optional',
  classificationRequirement: 'Slot requirement',
  classificationType: 'Value type',
  classificationText: 'Text',
  classificationInteger: 'Integer',
  classificationDecimal: 'Decimal number',
  classificationEnum: 'Enumeration',
  classificationBoolean: 'Boolean',
  classificationMultiSelect: 'Multi-select',
  classificationChoiceIds: 'Allowed choice IDs',
  classificationMaxSelections: 'Maximum selections',
  attributeChoiceIdsHint:
    'Enter 1–16 distinct IDs, one per line. Start with a lowercase ASCII letter, then use lowercase ASCII letters, digits, hyphens or underscores (up to 32 characters total). IDs stay the same in every language.',
  attributeMaxSelectionsHint:
    'Enter a whole number from 1 to 8, no greater than the number of allowed IDs.',
  classificationTrue: 'Yes',
  classificationFalse: 'No',
  classificationUnit: 'Unit',
  classificationRange: 'Inclusive bounds',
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
    'To check a multi-select slot, use one choice ID as the only filter.',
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
    'Enter both endpoints in the attribute’s unit, with the minimum at or below the maximum.',
  classifiedTextMembership:
    'Choice membership is available only without text search. Clear the search text or choose another attribute.',
  classifiedTextUnsupported:
    'This service does not offer text with these filters. Clear the text to use the classification filters alone.',
  classifiedDuplicate: 'Choose a different attribute for each filter.',
  classifiedInvalidValue:
    'Enter or choose a valid exact value for this attribute.',
  classifiedGrantRequired:
    'Finding articles by classification also requires article read access in this scope.',
  classifiedPageLoaded: 'Article catalog page loaded.',
  classifiedEmpty: 'No articles match this page and filter.',
  classifiedDenied: 'Article catalog access was denied.',
  classifiedUnavailable: 'The article catalog is unavailable from Master Data.',
  classifiedUnsupported:
    'Master Data does not support the requested article catalog filters.',
  classifiedIncompatible:
    'Master Data rejected this attribute or value for the class revision. Choose another filter.',
  classifiedRetry: 'Retry article catalog read',
  classifiedFacets: 'Attribute counts',
  classifiedFacetsIntro:
    '{count} Articles of this class revision match the attribute filters.',
  classifiedFacetsPartial:
    'Text search and catalog filters are not part of these counts.',
  classifiedFacetsLoading: 'Loading attribute counts…',
  classifiedFacetsUnsupported:
    'Master Data does not provide attribute counts for this class.',
  classifiedFacetsDenied: 'Master Data denied the attribute counts.',
  classifiedFacetsUnavailable: 'Attribute counts are unavailable.',
  classifiedFacetsMembership:
    'Attribute counts are not available with a contains filter.',
  classifiedFacetNoValues: 'No value recorded',
  classifiedFacetRecorded: 'With a value',
  classifiedFacetUnknown: 'Without a value',
  classifiedAssignmentRevision: 'Attributes version',
  attributesTitle: 'Attributes',
  attributesClass: 'Class',
  attributesEdit: 'Edit attributes',
  attributesSave: 'Save attributes',
  attributesAssign: 'Choose a class',
  attributesNewerClass: 'Class version',
  attributesChoices: 'Allowed values',
  attributesRequired: 'Enter a value; this attribute is required.',
  assignmentGoal: 'Assign article classification',
  assignmentFindArticle:
    'Find the existing article by article no. or exact name in the Workspace search, then open its details to assign nominal values.',
  assignmentNone: 'This article has no class and no attributes yet.',
  assignmentRevisionMissing: 'This version of the attributes was not found.',
  assignmentInvalidLink: 'This link is not valid.',
  assignmentLink: 'Open this version',
  assignmentLatest: 'Back to the current attributes',
  assignmentUnknownValue: 'Unknown',
  assignmentKnownNone: 'None',
  assignmentRecordSelection: 'The selection is known',
  assignmentSelectionRequired:
    'This attribute is required. Tick “The selection is known”; leaving all options empty then means none.',
  assignmentSelectionLimit: 'Choose fewer options.',
  assignmentChooseClass: 'Choose a class',
  assignmentNoClasses: 'There are no article classes to choose from.',
  assignmentDecimalHint:
    'Use up to 18 whole digits and 6 decimal places, without grouping.',
  assignmentInvalid: 'Enter a valid value.',
  assignmentTooLarge:
    'These values are too long to be saved. Shorten the texts.',
  assignmentBack: 'Back to editing',
  assignmentSaved: 'Attributes saved.',
  assignmentMatching: 'Attributes saved.',
  assignmentDifferent:
    'Someone else changed the attributes in the meantime. Load the current values before you edit again.',
  assignmentUnconfirmed:
    'It is not certain that the attributes were saved. Check again.',
  assignmentConflictUnconfirmed:
    'Someone else changed the attributes in the meantime, and the current values could not be loaded. Check again.',
  assignmentCheck: 'Check again',
  assignmentReload: 'Load current values',
  assignmentRejected:
    'These values were refused. Check the class and the values.',
  assignmentOutsideBounds: 'This value is outside the allowed range.',
  assignmentLimit: 'These attributes can no longer be changed.',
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
    'Der Zugriffskontext hat sich geändert. Der vorherige Entwurf wurde verworfen.',
  articleClasses: 'Artikelklassen',
  browseArticleClasses: 'Artikelklassen durchsuchen',
  classificationIntro:
    'Wähle eine veröffentlichte Klasse aus, um ihre genaue Revision und ihre typisierten Attribute anzuzeigen.',
  classifiedChooseClass:
    'Wähle eine veröffentlichte Klassenrevision, um ihr aktuell zugeordnete Artikel zu finden.',
  attributeDefinitions: 'Wiederverwendbare Attributdefinitionen',
  attributeDefinitionsIntro:
    'Suche unveränderliche Definitionen, die veröffentlichte Klassen wiederverwenden können.',
  attributeCreate: 'Wiederverwendbares Attribut anlegen',
  attributeCreateIntro:
    'Ein Attribut beschreibt eine Eigenschaft, zum Beispiel die Nennspannung, und kann zu mehreren Klassen gehören. Vor dem Anlegen prüfst du es noch einmal.',
  attributeCreateSignIn:
    'Melde dich über den Arbeitsbereichszugang an, um eine Attributdefinition anzulegen.',
  attributeDefineRequired:
    'Im gewählten Bereich fehlt die Berechtigung, Klassifikationsattribute zu definieren.',
  attributeCanonicalName: 'Name',
  attributeLocaleView:
    'Bezeichnung und Synonyme werden in der aktuellen Arbeitsbereichssprache angezeigt. Wechsle die Sprache, um die andere Sprachfassung zu sehen.',
  attributeLabel: 'Bezeichnung (optional)',
  attributeSynonyms: 'Synonyme',
  attributeGerman: 'Deutsch (DE)',
  attributeEnglish: 'Englisch (EN)',
  attributeUnitHint:
    'Gib den exakten Code einer bereits in diesem Bereich registrierten Einheit ein, zum Beispiel KG. Die Stammdaten prüfen die Registrierung beim Übernehmen.',
  attributeRangeOptional: 'Grenzen (optional)',
  attributeRangeMin: 'Untergrenze',
  attributeRangeMax: 'Obergrenze',
  attributeBothBounds:
    'Gib beide Grenzen ein oder lass beide Felder leer, wenn keine Grenzen gelten sollen.',
  attributeIntegerBoundsHint:
    'Verwende ganze Zahlen von −2147483648 bis 2147483647.',
  attributeDecimalBoundsHint:
    'Verwende nichtnegative Werte in der Einheit der Definition, mit bis zu 18 Vorkommastellen und 6 Nachkommastellen, ohne Tausendertrennzeichen.',
  attributeInvertedRange:
    'Die Definition wurde abgelehnt: Die Untergrenze darf nicht größer als die Obergrenze sein.',
  attributeUnregisteredUnit:
    'Die Definition wurde abgelehnt: Die Einheit ist in diesem Bereich nicht registriert.',
  attributeChoicesHint: 'Gib 1–16 unterschiedliche Werte ein, einen pro Zeile.',
  attributeSynonymsHint:
    'Optional: bis zu vier unterschiedliche Synonyme, eines pro Zeile. Wenn du Synonyme eingibst, ist eine Bezeichnung erforderlich.',
  attributeInvalidUnit:
    'Verwende 1–16 Zeichen: zuerst A–Z, danach A–Z, Ziffern oder Bindestriche.',
  attributeInvalidChoices:
    'Gib 1–16 unterschiedliche, nicht leere Werte mit 1–120 Zeichen pro Zeile ohne Steuerzeichen ein.',
  attributeInvalidLabel:
    'Gib eine nicht leere Bezeichnung mit 1–120 Zeichen ohne Steuerzeichen ein.',
  attributeInvalidSynonyms:
    'Gib bis zu vier unterschiedliche, nicht leere Synonyme an, die von der Bezeichnung abweichen: 1–120 Zeichen pro Zeile ohne Steuerzeichen.',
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
  classificationDefinition: 'Unveränderliche Attributdefinition',
  classificationDefinitionIntro:
    'Prüfe den Werttyp und die zulässigen Werte dieser Definition.',
  classificationAttributeLoaded: 'Attributdefinition geladen.',
  classificationRevision: 'Veröffentlichte Klassenrevision',
  classificationRevisionIntro:
    'Pflichtattribute und optionale Attribute beschreiben die Nennspezifikation dieser Revision.',
  classificationClassId: 'Klassen-ID',
  classificationAttributeId: 'Attribut-ID',
  classificationTermApplied: 'Gesucht nach:',
  classificationSearchPrompt:
    'Gib einen exakten Begriff ein, um Treffer in diesem Bereich zu finden.',
  classificationNoTerm:
    'Für diesen exakten Begriff gibt es in diesem Bereich keine Treffer.',
  classificationUnique:
    'Ein exakter Treffer. Öffne ihn, um die gespeicherte Revision zu prüfen.',
  classificationAmbiguous:
    'Der Begriff ist mehrdeutig. Zwei Treffer werden angezeigt; weitere sind möglich. Prüfe IDs und Revisionen, bevor du einen Treffer öffnest.',
  classificationDiscoveryUnavailable:
    'Die exakte Begriffssuche ist bei den Stammdaten nicht verfügbar. Kanonische Namen kannst du separat durchsuchen.',
  classificationLocalizedUnavailable:
    'Für diesen Datensatz ist der lokalisierte Abruf nicht verfügbar.',
  classificationCanonicalView: 'Namen wie erfasst, ohne Übersetzung.',
  classificationReadCanonical: 'Namen wie erfasst anzeigen',
  classificationReadLocalized: 'Übersetzte Namen anzeigen',
  classificationInvalidName: 'Gib 1–120 Zeichen ohne Steuerzeichen ein.',
  classificationEmpty:
    'Für diese Seite und diesen Filter gibt es keine Einträge.',
  classificationPageLoaded: 'Seite geladen.',
  classificationRevisionLoaded: 'Klassenrevision geladen.',
  classificationPartial:
    'Einige Merkmale dieser Klasse konnten nicht geladen werden.',
  classificationRetry: 'Erneut laden',
  classificationUnavailable: 'Die Klassendaten konnten nicht geladen werden.',
  classificationUnsupported:
    'Diese Klasse enthält Merkmale, die hier nicht angezeigt werden können.',
  classificationUnknown:
    'Diese Klassenrevision wurde im verlinkten Bereich nicht gefunden.',
  classificationDenied: 'Du hast keinen Zugriff auf Artikelklassen.',
  classificationGrantRequired:
    'Im gewählten Bereich fehlt die Leseberechtigung für Klassifikationsdaten.',
  classificationSignIn:
    'Melde dich über den Arbeitsbereichszugang an, um Klassifikationen anzuzeigen.',
  classificationInvalidLink:
    'Dieser Link bezeichnet keinen exakten Klassifikationsdatensatz mit verifiziertem Bereich.',
  classificationAuthoringInvalidLink:
    'Dieser Link zur Klassifikationsbearbeitung ist ungültig.',
  classificationUnknownAttribute:
    'Die Definition wurde in diesem Bereich nicht gefunden.',
  classificationUnavailableAttribute: 'Die Definition ist nicht verfügbar.',
  classificationRequired: 'Pflichtattribut',
  classificationOptional: 'Optional',
  classificationRequirement: 'Verbindlichkeit',
  classificationType: 'Werttyp',
  classificationText: 'Text',
  classificationInteger: 'Ganzzahl',
  classificationDecimal: 'Dezimalzahl',
  classificationEnum: 'Auswahlliste',
  classificationBoolean: 'Ja/Nein',
  classificationMultiSelect: 'Mehrfachauswahl',
  classificationChoiceIds: 'Zulässige Auswahl-IDs',
  classificationMaxSelections: 'Maximale Anzahl ausgewählter Werte',
  attributeChoiceIdsHint:
    'Gib 1–16 unterschiedliche IDs ein, eine pro Zeile. Beginne mit einem ASCII-Kleinbuchstaben und verwende danach nur ASCII-Kleinbuchstaben, Ziffern, Bindestriche oder Unterstriche (insgesamt bis zu 32 Zeichen). IDs bleiben in allen Sprachen gleich.',
  attributeMaxSelectionsHint:
    'Gib eine ganze Zahl von 1 bis 8 ein, höchstens so viele wie zulässige IDs.',
  classificationTrue: 'Ja',
  classificationFalse: 'Nein',
  classificationUnit: 'Einheit',
  classificationRange: 'Inklusive Grenzen',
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
    'Für eine Mehrfachauswahl ist nur eine Auswahl-ID als einziger Filter zulässig.',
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
    'Gib beide Grenzen in der Einheit des Attributs ein. Das Minimum darf nicht über dem Maximum liegen.',
  classifiedTextMembership:
    'Auswahl-IDs lassen sich nur ohne Textsuche filtern. Lösche den Suchtext oder wähle ein anderes Attribut.',
  classifiedTextUnsupported:
    'Dieser Dienst bietet keine Textsuche mit diesen Filtern. Lösche den Suchtext, um nur nach Klassifikation zu filtern.',
  classifiedDuplicate: 'Wähle für jeden Filter ein anderes Attribut.',
  classifiedInvalidValue:
    'Gib einen gültigen exakten Wert für dieses Attribut ein oder wähle ihn aus.',
  classifiedGrantRequired:
    'Für die Artikelsuche nach Klassifikation ist in diesem Bereich auch die Leseberechtigung für Artikel erforderlich.',
  classifiedPageLoaded: 'Artikelkatalogseite geladen.',
  classifiedEmpty:
    'Auf dieser Seite gibt es keine Artikel, die dem Filter entsprechen.',
  classifiedDenied: 'Der Zugriff auf den Artikelkatalog wurde verweigert.',
  classifiedUnavailable:
    'Der Artikelkatalog ist bei den Stammdaten nicht verfügbar.',
  classifiedUnsupported:
    'Die Stammdaten unterstützen die angeforderten Filter für den Artikelkatalog nicht.',
  classifiedIncompatible:
    'Das Attribut oder der Wert für diese Klassenrevision wurde abgelehnt. Wähle einen anderen Filter.',
  classifiedRetry: 'Artikelkatalog erneut abrufen',
  classifiedFacets: 'Merkmalszählung',
  classifiedFacetsIntro:
    '{count} Artikel dieser Klassenrevision erfüllen die Merkmalsfilter.',
  classifiedFacetsPartial:
    'Textsuche und Katalogfilter sind in dieser Zählung nicht enthalten.',
  classifiedFacetsLoading: 'Merkmalszählung wird geladen …',
  classifiedFacetsUnsupported:
    'Die Stammdaten stellen für diese Klasse keine Merkmalszählung bereit.',
  classifiedFacetsDenied: 'Die Stammdaten verweigern die Merkmalszählung.',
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
  assignmentInvalidLink: 'Dieser Link ist ungültig.',
  assignmentLink: 'Diese Fassung öffnen',
  assignmentLatest: 'Zurück zu den aktuellen Merkmalen',
  assignmentUnknownValue: 'Unbekannt',
  assignmentKnownNone: 'Keine',
  assignmentRecordSelection: 'Die Auswahl ist bekannt',
  assignmentSelectionRequired:
    'Dieses Merkmal ist Pflicht. Setze den Haken bei „Die Auswahl ist bekannt“; ohne weitere Auswahl heißt das: keine.',
  assignmentSelectionLimit: 'Wähle weniger Optionen.',
  assignmentChooseClass: 'Klasse wählen',
  assignmentNoClasses: 'Es gibt keine Artikelklassen zur Auswahl.',
  assignmentDecimalHint:
    'Verwende bis zu 18 Vorkomma- und 6 Nachkommastellen ohne Gruppierung.',
  assignmentInvalid: 'Gib einen gültigen Wert ein.',
  assignmentTooLarge:
    'Diese Werte sind zu lang zum Speichern. Kürze die Texte.',
  assignmentBack: 'Zurück zur Bearbeitung',
  assignmentSaved: 'Merkmale gespeichert.',
  assignmentMatching: 'Merkmale gespeichert.',
  assignmentDifferent:
    'Jemand anderes hat die Merkmale inzwischen geändert. Lade die aktuellen Werte, bevor du sie erneut bearbeitest.',
  assignmentUnconfirmed:
    'Es ist nicht sicher, ob die Merkmale gespeichert wurden. Prüfe es erneut.',
  assignmentConflictUnconfirmed:
    'Jemand anderes hat die Merkmale inzwischen geändert, und die aktuellen Werte konnten nicht geladen werden. Prüfe es erneut.',
  assignmentCheck: 'Erneut prüfen',
  assignmentReload: 'Aktuelle Werte laden',
  assignmentRejected:
    'Diese Werte wurden abgelehnt. Prüfe die Klasse und die Werte.',
  assignmentOutsideBounds:
    'Dieser Wert liegt außerhalb des erlaubten Bereichs.',
  assignmentLimit: 'Diese Merkmale können nicht mehr geändert werden.',
};
