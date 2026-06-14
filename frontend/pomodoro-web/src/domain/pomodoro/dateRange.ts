export function getTodayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export function getIsoDateDaysAgo(days: number) {
  const value = new Date();
  value.setDate(value.getDate() - days);
  return value.toISOString().slice(0, 10);
}
