// What the material an order used has cost, next to what was planned (Goal 5).
export const orderMaterialCostEn = {
  materialCost: 'Material used',
  materialCostHelp:
    'Delivered or built in so far, at the price of the latest purchase before it was used, else at the purchase price of the article. Working hours are not included.',
  materialCostSoFar: 'Cost so far',
  materialCostPlanned: 'Planned in the calculation',
  materialCostArticle: 'Article',
  materialCostNoPrice: 'No price',
  materialCostOpen:
    'There is no total: a part has no purchase price, or the prices have different currencies.',
  materialCostUnavailable:
    'The cost of the material could not be read. Try again later.',
} satisfies Record<string, string>;

export const orderMaterialCostDe: Record<
  keyof typeof orderMaterialCostEn,
  string
> = {
  materialCost: 'Verbrauchtes Material',
  materialCostHelp:
    'Bisher geliefert oder verbaut, zum Preis der letzten Bestellung vor dem Verbrauch, sonst zum Einkaufspreis des Artikels. Arbeitsstunden sind nicht enthalten.',
  materialCostSoFar: 'Kosten bisher',
  materialCostPlanned: 'In der Kalkulation geplant',
  materialCostArticle: 'Artikel',
  materialCostNoPrice: 'Kein Preis',
  materialCostOpen:
    'Es gibt keine Summe: Ein Teil hat keinen Einkaufspreis, oder die Preise haben verschiedene Währungen.',
  materialCostUnavailable:
    'Die Materialkosten konnten nicht gelesen werden. Versuche es später erneut.',
};
