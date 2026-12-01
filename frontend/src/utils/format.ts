export function formatInrPrice(amount: number): string {
  const hasFraction = Math.abs(amount % 1) > 0.001;
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}
