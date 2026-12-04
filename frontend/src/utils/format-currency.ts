const numberFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatChips(value: number): string {
  const unit = Math.abs(value) === 1 ? "Ficha" : "Fichas";
  return `${numberFormatter.format(value)} ${unit}`;
}

export function formatCurrencyFromCents(cents: string): string {
  return formatChips(Number(cents) / 100);
}

export function formatCurrencyFromReais(value: number): string {
  return formatChips(value);
}
