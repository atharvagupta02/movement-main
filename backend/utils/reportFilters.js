/** Shared report period/date-range helpers (date inputs use YYYY-MM-DD). */
export const toNum = (v) =>
  v === undefined || v === null || v === "" ? null : Number(v);

export const matchesPeriod = (dateValue, month, year) => {
  if (!dateValue) return false;
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return false;
  const monthOk = month ? d.getUTCMonth() + 1 === month : true;
  const yearOk = year ? d.getUTCFullYear() === year : true;
  return monthOk && yearOk;
};

export const matchesPeriodString = (ymString, month, year) => {
  if (!ymString || typeof ymString !== "string") return false;
  const [yStr, mStr] = ymString.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  const monthOk = month ? m === month : true;
  const yearOk = year ? y === year : true;
  return monthOk && yearOk;
};

const dateKey = (value) => {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value))
    return value.slice(0, 10);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

export const matchesDateRange = (value, dateFrom, dateTo) => {
  const key = dateKey(value);
  if (!key) return false;
  return (!dateFrom || key >= dateFrom) && (!dateTo || key <= dateTo);
};

// Salary pay-months are YYYY-MM. Include a month if it overlaps the selected range.
export const matchesMonthStringDateRange = (ymString, dateFrom, dateTo) => {
  if (!/^\d{4}-\d{2}$/.test(ymString || "")) return false;
  const [year, month] = ymString.split("-").map(Number);
  const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
  const nextMonth = new Date(Date.UTC(year, month, 1));
  const monthEnd = new Date(nextMonth.getTime() - 86400000)
    .toISOString()
    .slice(0, 10);
  return (
    (!dateFrom || monthEnd >= dateFrom) && (!dateTo || monthStart <= dateTo)
  );
};
