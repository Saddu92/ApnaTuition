const formatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export default function formatCurrency(amount) {
  return formatter.format(Number(amount || 0));
}
