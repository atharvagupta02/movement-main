import PropTypes from "prop-types";

export default function DateRangeFilter({
  fromDate,
  toDate,
  onFromDate,
  onToDate,
  onClear,
  compact = false,
}) {
  return (
    <div
      className={
        compact
          ? "flex flex-wrap items-end gap-2"
          : "flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-3"
      }
    >
      <div>
        <label
          className="mb-1 block text-xs font-semibold text-slate-500"
          htmlFor="report-date-from"
        >
          From date
        </label>
        <input
          id="report-date-from"
          type="date"
          value={fromDate || ""}
          max={toDate || undefined}
          onChange={(e) => onFromDate(e.target.value)}
          className="min-w-[145px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
        />
      </div>
      <div>
        <label
          className="mb-1 block text-xs font-semibold text-slate-500"
          htmlFor="report-date-to"
        >
          To date
        </label>
        <input
          id="report-date-to"
          type="date"
          value={toDate || ""}
          min={fromDate || undefined}
          onChange={(e) => onToDate(e.target.value)}
          className="min-w-[145px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
        />
      </div>
      {(fromDate || toDate) && (
        <button
          type="button"
          onClick={onClear}
          className="rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
        >
          Clear custom dates
        </button>
      )}
      {!compact && (
        <p className="w-full text-xs text-slate-400">
          Custom dates override the month/year filter.
        </p>
      )}
    </div>
  );
}

DateRangeFilter.propTypes = {
  fromDate: PropTypes.string,
  toDate: PropTypes.string,
  onFromDate: PropTypes.func.isRequired,
  onToDate: PropTypes.func.isRequired,
  onClear: PropTypes.func.isRequired,
  compact: PropTypes.bool,
};
