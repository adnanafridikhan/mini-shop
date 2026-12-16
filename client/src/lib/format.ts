const aed = new Intl.NumberFormat("en-AE", {
  style: "currency",
  currency: "AED",
  minimumFractionDigits: 2,
});

export function formatPrice(amount: number) {
  return aed.format(amount);
}

const dateTime = new Intl.DateTimeFormat("en-AE", { dateStyle: "medium", timeStyle: "short" });

export function formatDateTime(iso: string) {
  return dateTime.format(new Date(iso));
}
