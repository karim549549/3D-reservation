const CAIRO = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

/** The date and the time of day at the restaurant, wherever the visitor is. */
export function cairoNow() {
  const part = Object.fromEntries(CAIRO.formatToParts(new Date()).map((p) => [p.type, p.value]));
  return { date: `${part.year}-${part.month}-${part.day}`, hours: Number(part.hour) + Number(part.minute) / 60 };
}

export function addDays(iso: string, days: number) {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
