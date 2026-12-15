import React, {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Plus,
  Search,
  Download,
  FileText,
  Pencil,
  Trash2,
  X,
  TrendingUp,
  Wallet,
  Users,
  CalendarDays,
  RefreshCw,
  IndianRupee,
  Eye,
  Trophy,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { canDelete, canEdit, canFeedData } from "../utils/roleCheck";
import jsPDF from "jspdf";

/*
  Investment management.
  Same API as before (GET, POST, PUT /:id, DELETE /:id on /api/report/investments).
  One filter panel drives the summary, the breakdowns, the table and the CSV file,
  so every number on the page always matches what you see in the list.
  Theme: brand blue #0B4BAA, deep navy #051F4A, cyan #00C2CB.
*/

const API = import.meta.env.VITE_BACKEND_URL;
const BASE_URL = `${API}/api/report/investments`;
const PAGE_SIZE = 10;

const INVESTMENT_TYPES = [
  "Owner Capital",
  "Partner Capital",
  "Private Investor",
  "Business Loan",
  "Equipment Funding",
  "Property Funding",
  "Other",
];

const PAYMENT_METHODS = [
  "UPI",
  "Cash",
  "Bank Transfer",
  "Cheque",
  "Debit Card",
  "Credit Card",
];

/* ---------------- helpers ---------------- */
const pad = (n) => String(n).padStart(2, "0");
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const dateOnly = (v) => (v ? String(v).slice(0, 10) : "");

const dateLabel = (value) => {
  const key = dateOnly(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return "—";
  return new Date(`${key}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const compact = (value) =>
  `₹${new Intl.NumberFormat("en-IN", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(Number(value) || 0)}`;

const monthShort = (key) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", {
    month: "short",
    year: "2-digit",
  });
};

const getToken = () =>
  localStorage.getItem("webapptoken") || localStorage.getItem("token") || "";
const authHeaders = () => {
  const token = getToken();
  return {
    token: token,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const idOf = (item) => item._id || item.id;

const EMPTY_FORM = {
  investorName: "",
  investorContact: "",
  investmentType: "Owner Capital",
  amount: "",
  investmentDate: todayStr(),
  paymentMethod: "Bank Transfer",
  referenceNumber: "",
  notes: "",
};

/* ---------------- ui pieces ---------------- */
const inputBase =
  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-4";
const inputOk =
  "border-slate-300 focus:border-[#0B4BAA] focus:ring-[#00C2CB]/20";
const inputErr = "border-rose-400 focus:border-rose-500 focus:ring-rose-500/10";

const Card = ({ className = "", children }) => (
  <div
    className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 ${className}`}
  >
    {children}
  </div>
);

const Section = ({ title, sub, children }) => (
  <section className="space-y-4">
    <div>
      <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
        {title}
      </h2>
      {sub && <p className="mt-0.5 text-sm text-slate-500">{sub}</p>}
    </div>
    {children}
  </section>
);

const KPI_TONES = {
  blue: "bg-[#0B4BAA]/10 text-[#0B4BAA]",
  cyan: "bg-[#00C2CB]/15 text-[#0A8C93]",
  emerald: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
};

function SummaryCard({ title, value, detail, icon, tone }) {
  return (
    <Card>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-500">{title}</p>
        <span
          className={`grid h-10 w-10 place-items-center rounded-xl ${KPI_TONES[tone]}`}
        >
          {icon}
        </span>
      </div>
      <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[26px]">
        {value}
      </p>
      <p className="mt-1 truncate text-[13px] text-slate-500">{detail}</p>
    </Card>
  );
}

const FilterLabel = ({ htmlFor, children }) => (
  <label
    htmlFor={htmlFor}
    className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-400"
  >
    {children}
  </label>
);

// One labelled field. Kept at module level so typing never loses focus.
const FormField = ({
  label,
  name,
  optional,
  error,
  className = "",
  children,
  ...props
}) => (
  <div className={className}>
    <label
      htmlFor={`inv-${name}`}
      className="mb-1.5 block text-sm font-semibold text-slate-700"
    >
      {label}
      {optional && (
        <span className="ml-1.5 text-xs font-normal text-slate-400">
          Optional
        </span>
      )}
    </label>
    {children || (
      <input
        id={`inv-${name}`}
        name={name}
        aria-invalid={error ? true : undefined}
        className={`${inputBase} ${error ? inputErr : inputOk}`}
        {...props}
      />
    )}
    {error && <p className="mt-1.5 text-xs text-rose-600">{error}</p>}
  </div>
);

// Escape closes, and the page behind does not scroll
function useModal(onClose, busy = false) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, busy]);
}

function Modal({
  title,
  subtitle,
  onClose,
  busy = false,
  wide = false,
  children,
}) {
  useModal(onClose, busy);
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="inv-modal-title"
        className={`flex max-h-[92vh] w-full ${wide ? "max-w-3xl" : "max-w-xl"} flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-900/10`}
      >
        <header className="flex items-start justify-between gap-4 bg-gradient-to-br from-[#0B4BAA] to-[#051F4A] px-6 py-5 text-white">
          <div>
            <h2
              id="inv-modal-title"
              className="text-xl font-semibold tracking-tight"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-sm text-blue-100/80">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="rounded-lg p-2 text-blue-100/80 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}

/* Inflow per month (amounts) */
const MonthChart = ({ data }) => {
  const max = Math.max(1, ...data.map((d) => d.total));
  return (
    <div
      className="flex h-52 items-end gap-3"
      role="img"
      aria-label={`Investment received per month: ${data.map((d) => `${monthShort(d.key)} ${compact(d.total)}`).join(", ")}`}
    >
      {data.map((d) => (
        <div
          key={d.key}
          className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
        >
          <span className="text-xs font-semibold text-slate-600">
            {compact(d.total)}
          </span>
          <div className="flex w-full flex-1 items-end">
            <div
              className="w-full rounded-t-lg bg-gradient-to-t from-[#0B4BAA] to-[#2B7BE4]"
              style={{ height: `${Math.max((d.total / max) * 100, 4)}%` }}
              title={`${monthShort(d.key)}: ${money(d.total)}, ${d.count} ${d.count === 1 ? "entry" : "entries"}`}
            />
          </div>
          <span className="text-xs font-medium text-slate-500">
            {monthShort(d.key)}
          </span>
        </div>
      ))}
    </div>
  );
};

/* ---------------- page ---------------- */
export default function Investment() {
  const currentEmployee = (() => {
    try {
      return JSON.parse(localStorage.getItem("loginEmployeeData"));
    } catch {
      return null;
    }
  })();
  const canDeleteInv = canDelete(currentEmployee);
  const canEditInv = canEdit(currentEmployee);
  const canAddInv = canFeedData(currentEmployee);

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  // filters: they drive the summary, breakdowns, table and the CSV
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [methodFilter, setMethodFilter] = useState("All");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // table only
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);

  const fetchInvestments = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await fetch(BASE_URL, { headers: { ...authHeaders() } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(data.message || "Unable to load investments.");
      const rows = Array.isArray(data)
        ? data
        : data.investments || data.data || [];
      setRecords(rows);
    } catch (err) {
      setLoadError(
        err.message || "Something went wrong while loading investments.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvestments();
  }, [fetchInvestments]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(
    () => setPage(1),
    [search, typeFilter, methodFilter, fromDate, toDate, sortBy],
  );

  /* ---------- the one filtered list ---------- */
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return records.filter((item) => {
      if (
        term &&
        ![
          item.investorName,
          item.investorContact,
          item.investmentType,
          item.referenceNumber,
          item.notes,
        ].some((v) =>
          String(v || "")
            .toLowerCase()
            .includes(term),
        )
      )
        return false;
      if (typeFilter !== "All" && item.investmentType !== typeFilter)
        return false;
      if (methodFilter !== "All" && item.paymentMethod !== methodFilter)
        return false;
      const day = dateOnly(item.investmentDate);
      if (fromDate && (!day || day < fromDate)) return false;
      if (toDate && (!day || day > toDate)) return false;
      return true;
    });
  }, [records, search, typeFilter, methodFilter, fromDate, toDate]);

  const sorted = useMemo(() => {
    const list = [...filtered];
    list.sort((a, b) => {
      if (sortBy === "highest")
        return (Number(b.amount) || 0) - (Number(a.amount) || 0);
      const d = dateOnly(b.investmentDate).localeCompare(
        dateOnly(a.investmentDate),
      );
      return sortBy === "oldest" ? -d : d;
    });
    return list;
  }, [filtered, sortBy]);

  const stats = useMemo(() => {
    const total = filtered.reduce((s, i) => s + (Number(i.amount) || 0), 0);
    const monthKey = todayStr().slice(0, 7);
    const thisMonth = filtered
      .filter((i) => dateOnly(i.investmentDate).slice(0, 7) === monthKey)
      .reduce((s, i) => s + (Number(i.amount) || 0), 0);
    const investors = new Set(
      filtered
        .map((i) =>
          String(i.investorName || "")
            .trim()
            .toLowerCase(),
        )
        .filter(Boolean),
    ).size;
    const largest = filtered.reduce(
      (best, i) =>
        !best || (Number(i.amount) || 0) > (Number(best.amount) || 0)
          ? i
          : best,
      null,
    );

    const typeMap = {};
    const monthMap = {};
    filtered.forEach((i) => {
      const amt = Number(i.amount) || 0;
      const t = i.investmentType || "Other";
      typeMap[t] ||= { type: t, total: 0, count: 0 };
      typeMap[t].total += amt;
      typeMap[t].count += 1;
      const k = dateOnly(i.investmentDate).slice(0, 7);
      if (k) {
        monthMap[k] ||= { key: k, total: 0, count: 0 };
        monthMap[k].total += amt;
        monthMap[k].count += 1;
      }
    });

    return {
      total,
      thisMonth,
      investors,
      largest,
      types: Object.values(typeMap).sort((a, b) => b.total - a.total),
      months: Object.values(monthMap)
        .sort((a, b) => a.key.localeCompare(b.key))
        .slice(-6),
    };
  }, [filtered]);

  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const pageRows = sorted.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const chips = [
    typeFilter !== "All" && {
      key: "t",
      label: typeFilter,
      clear: () => setTypeFilter("All"),
    },
    methodFilter !== "All" && {
      key: "m",
      label: methodFilter,
      clear: () => setMethodFilter("All"),
    },
    fromDate && {
      key: "f",
      label: `From ${dateLabel(fromDate)}`,
      clear: () => setFromDate(""),
    },
    toDate && {
      key: "to",
      label: `To ${dateLabel(toDate)}`,
      clear: () => setToDate(""),
    },
    search.trim() && {
      key: "q",
      label: `Search: "${search.trim()}"`,
      clear: () => setSearch(""),
    },
  ].filter(Boolean);
  const clearAll = () => {
    setSearch("");
    setTypeFilter("All");
    setMethodFilter("All");
    setFromDate("");
    setToDate("");
  };

  /* ---------- form ---------- */
  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, investmentDate: todayStr() });
    setErrors({});
    setSaveError("");
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      investorName: item.investorName || "",
      investorContact: item.investorContact || "",
      investmentType: item.investmentType || "Owner Capital",
      amount: item.amount ?? "",
      investmentDate: dateOnly(item.investmentDate),
      paymentMethod: item.paymentMethod || "Bank Transfer",
      referenceNumber: item.referenceNumber || "",
      notes: item.notes || "",
    });
    setErrors({});
    setSaveError("");
    setModalOpen(true);
  };

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: "" } : prev));
  };
  const onChange = (e) => {
    const { name, value } = e.target;
    if (name === "amount" && !/^\d*\.?\d{0,2}$/.test(value)) return;
    if (name === "investorContact" && !/^\d*$/.test(value)) return;
    updateField(name, value);
  };
  const bind = (name) => ({ value: form[name], onChange, error: errors[name] });

  const validate = () => {
    const e = {};
    if (!form.investorName.trim())
      e.investorName = "Enter the investor or source name.";
    if (!(Number(form.amount) > 0))
      e.amount = "Amount must be greater than zero.";
    if (!form.investmentDate) e.investmentDate = "Select the investment date.";
    else if (form.investmentDate > todayStr())
      e.investmentDate = "The date cannot be in the future.";
    if (form.investorContact && form.investorContact.length < 10)
      e.investorContact = "Enter a 10-digit number.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaveError("");
    if (!validate()) return;

    setSaving(true);
    try {
      const url = editing ? `${BASE_URL}/${idOf(editing)}` : BASE_URL;
      const response = await fetch(url, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ ...form, amount: Number(form.amount) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(data.message || "Unable to save investment.");
      setModalOpen(false);
      setToast({
        type: "success",
        text: editing ? "Investment updated." : "Investment added.",
      });
      await fetchInvestments();
    } catch (err) {
      setSaveError(err.message || "Unable to save investment.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    const id = idOf(item);
    if (
      !id ||
      !window.confirm(
        `Delete investment of ${money(item.amount)} from ${item.investorName || "this source"}? This action cannot be undone.`,
      )
    )
      return;
    try {
      const response = await fetch(`${BASE_URL}/${id}`, {
        method: "DELETE",
        headers: { ...authHeaders() },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(data.message || "Unable to delete investment.");
      setToast({ type: "success", text: "Investment deleted." });
      await fetchInvestments();
    } catch (err) {
      setToast({
        type: "error",
        text: err.message || "Unable to delete investment.",
      });
    }
  };

  const exportCSV = () => {
    const headers = [
      "Date",
      "Investor / Source",
      "Contact",
      "Investment Type",
      "Amount",
      "Payment Method",
      "Reference",
      "Notes",
    ];
    const rows = sorted.map((item) => [
      dateLabel(item.investmentDate),
      item.investorName,
      item.investorContact,
      item.investmentType,
      item.amount,
      item.paymentMethod,
      item.referenceNumber,
      item.notes,
    ]);
    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `movement-rehab-investments-${todayStr()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadInvestmentPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Movement Rehab - Investment Report", 14, 18);
    doc.setFontSize(9);
    doc.text(
      `Date range: ${fromDate || "Beginning"} to ${toDate || "Today"}`,
      14,
      25,
    );
    doc.text(
      `Entries: ${sorted.length} | Total: ${money(stats.total)}`,
      14,
      31,
    );
    let y = 42;
    doc.setFont(undefined, "bold");
    doc.text("Date", 14, y);
    doc.text("Investor", 42, y);
    doc.text("Type", 92, y);
    doc.text("Amount", 153, y);
    doc.setFont(undefined, "normal");
    y += 7;
    sorted.forEach((item) => {
      if (y > 278) {
        doc.addPage();
        y = 18;
      }
      doc.text(dateLabel(item.investmentDate), 14, y);
      doc.text(String(item.investorName || "-").slice(0, 26), 42, y);
      doc.text(String(item.investmentType || "-").slice(0, 28), 92, y);
      doc.text(money(item.amount), 153, y);
      y += 7;
    });
    doc.save(
      `Movement-Rehab-Investment-${fromDate || "all"}-${toDate || "all"}.pdf`,
    );
  };

  const monthName = new Date().toLocaleDateString("en-IN", { month: "long" });
  const maxType = Math.max(1, ...stats.types.map((t) => t.total));
  const scope = `${filtered.length} ${filtered.length === 1 ? "entry" : "entries"}${chips.length ? " matching your filters" : ""}`;

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Header */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Investments
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Record and manage the capital received by Movement Rehab.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={fetchInvestments}
            type="button"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />{" "}
            Refresh
          </button>
          <button
            onClick={exportCSV}
            type="button"
            disabled={!sorted.length}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-600 px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-emerald-700"
          >
            <Download size={16} /> Export CSV
          </button>
          <button
            onClick={downloadInvestmentPdf}
            type="button"
            disabled={!sorted.length}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-rose-600 hover:text-rose-700 disabled:opacity-50"
          >
            <FileText size={16} /> PDF
          </button>
          {canAddInv && (
            <button
              onClick={openAdd}
              type="button"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B4BAA] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#0B4BAA]/30 transition hover:bg-[#093d8c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] focus-visible:ring-offset-2"
            >
              <Plus size={16} /> Add investment
            </button>
          )}
        </div>
      </header>

      {/* Filters */}
      <section aria-label="Filters">
        <Card>
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold tracking-tight text-slate-800">
                Filters
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                These apply to everything below: the summary, breakdowns,
                records and the CSV file.
              </p>
            </div>
            <p className="rounded-full bg-[#0B4BAA]/10 px-3 py-1 text-sm font-semibold text-[#0B4BAA]">
              {loading
                ? "Loading..."
                : `${filtered.length} of ${records.length} records`}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <div className="xl:col-span-2">
              <FilterLabel htmlFor="inv-f-search">Search</FilterLabel>
              <div className="relative">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="inv-f-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Investor, type, reference or notes"
                  className={`${inputBase} ${inputOk} pl-9`}
                />
              </div>
            </div>
            <div>
              <FilterLabel htmlFor="inv-f-type">Investment type</FilterLabel>
              <select
                id="inv-f-type"
                className={`${inputBase} ${inputOk}`}
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="All">All types</option>
                {INVESTMENT_TYPES.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </div>
            <div>
              <FilterLabel htmlFor="inv-f-method">Payment method</FilterLabel>
              <select
                id="inv-f-method"
                className={`${inputBase} ${inputOk}`}
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
              >
                <option value="All">All methods</option>
                {PAYMENT_METHODS.map((method) => (
                  <option key={method}>{method}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <FilterLabel htmlFor="inv-f-from">From</FilterLabel>
                <input
                  id="inv-f-from"
                  type="date"
                  max={toDate || undefined}
                  className={`${inputBase} ${inputOk} px-3`}
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </div>
              <div>
                <FilterLabel htmlFor="inv-f-to">To</FilterLabel>
                <input
                  id="inv-f-to"
                  type="date"
                  min={fromDate || undefined}
                  className={`${inputBase} ${inputOk} px-3`}
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </div>
            </div>
          </div>

          {chips.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Active
              </span>
              {chips.map((c) => (
                <span
                  key={c.key}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0B4BAA]/10 py-1 pl-3 pr-1.5 text-xs font-semibold text-[#0B4BAA]"
                >
                  {c.label}
                  <button
                    type="button"
                    onClick={c.clear}
                    aria-label={`Remove filter ${c.label}`}
                    className="grid h-5 w-5 place-items-center rounded-full transition hover:bg-[#0B4BAA]/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB]"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={clearAll}
                className="ml-1 text-sm font-semibold text-slate-500 underline-offset-2 transition hover:text-[#0B4BAA] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB]"
              >
                Clear all
              </button>
            </div>
          )}
        </Card>
      </section>

      {loading ? (
        <div
          className="animate-pulse space-y-6"
          aria-busy="true"
          aria-label="Loading investments"
        >
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-2xl bg-slate-200" />
            ))}
          </div>
          <div className="h-72 rounded-2xl bg-slate-200" />
        </div>
      ) : loadError ? (
        <Card className="text-center">
          <p className="text-base font-bold text-slate-800">{loadError}</p>
          <button
            onClick={fetchInvestments}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0B4BAA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#093d8c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] focus-visible:ring-offset-2"
          >
            <RefreshCw size={15} /> Try again
          </button>
        </Card>
      ) : records.length === 0 ? (
        <Card className="py-14 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-500">
            <IndianRupee size={22} />
          </div>
          <p className="text-lg font-semibold text-slate-700">
            No investments recorded yet
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Add the first investment to start tracking the capital received.
          </p>
          {canAddInv && (
            <button
              onClick={openAdd}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0B4BAA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#093d8c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] focus-visible:ring-offset-2"
            >
              <Plus size={16} /> Add investment
            </button>
          )}
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="py-14 text-center">
          <p className="text-lg font-semibold text-slate-700">
            No investments match these filters
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Remove a filter or search term to see more.
          </p>
          <button
            onClick={clearAll}
            className="mt-4 rounded-xl bg-[#0B4BAA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#093d8c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] focus-visible:ring-offset-2"
          >
            Clear all filters
          </button>
        </Card>
      ) : (
        <>
          <Section title="Summary" sub={`Based on ${scope}.`}>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <SummaryCard
                tone="blue"
                title="Total investment"
                value={money(stats.total)}
                detail={`${filtered.length} ${filtered.length === 1 ? "entry" : "entries"}`}
                icon={<Wallet size={19} />}
              />
              <SummaryCard
                tone="cyan"
                title={`This month (${monthName})`}
                value={money(stats.thisMonth)}
                detail="Received in the current month"
                icon={<CalendarDays size={19} />}
              />
              <SummaryCard
                tone="emerald"
                title="Investors / sources"
                value={stats.investors}
                detail={`${filtered.length} investment ${filtered.length === 1 ? "entry" : "entries"}`}
                icon={<Users size={19} />}
              />
              <SummaryCard
                tone="amber"
                title="Largest investment"
                value={money(stats.largest?.amount)}
                detail={stats.largest?.investorName || "-"}
                icon={<Trophy size={19} />}
              />
            </div>
          </Section>

          <Section
            title="Breakdown"
            sub="Where the capital comes from, and when it arrived."
          >
            <div className="grid gap-6 xl:grid-cols-2">
              <Card>
                <div className="mb-4 flex items-start gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#0B4BAA]/10 text-[#0B4BAA]">
                    <IndianRupee size={18} />
                  </span>
                  <div>
                    <h3 className="text-base font-bold tracking-tight text-slate-800">
                      By investment type
                    </h3>
                    <p className="text-sm text-slate-500">
                      Share of the total amount
                    </p>
                  </div>
                </div>
                <ul className="space-y-4">
                  {stats.types.map((t) => {
                    const share = stats.total
                      ? (t.total / stats.total) * 100
                      : 0;
                    return (
                      <li key={t.type}>
                        <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                          <span className="font-semibold text-slate-700">
                            {t.type}{" "}
                            <span className="text-xs font-normal text-slate-400">
                              {t.count} {t.count === 1 ? "entry" : "entries"}
                            </span>
                          </span>
                          <span className="text-slate-500">
                            <b className="text-slate-800">{money(t.total)}</b> ·{" "}
                            {Math.round(share)}%
                          </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#0B4BAA] to-[#00C2CB]"
                            style={{ width: `${(t.total / maxType) * 100}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </Card>

              <Card>
                <div className="mb-4 flex items-start gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#0B4BAA]/10 text-[#0B4BAA]">
                    <TrendingUp size={18} />
                  </span>
                  <div>
                    <h3 className="text-base font-bold tracking-tight text-slate-800">
                      Received by month
                    </h3>
                    <p className="text-sm text-slate-500">
                      Last 6 months in this view
                    </p>
                  </div>
                </div>
                {stats.months.length ? (
                  <MonthChart data={stats.months} />
                ) : (
                  <p className="py-10 text-center text-sm text-slate-400">
                    No dated entries
                  </p>
                )}
              </Card>
            </div>
          </Section>

          <Section title="Investment records" sub={`Showing ${scope}.`}>
            <Card className="!p-0">
              <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500">
                  Filtered total:{" "}
                  <strong className="text-slate-800">
                    {money(stats.total)}
                  </strong>
                  {chips.length > 0 && (
                    <>
                      {" "}
                      <button
                        type="button"
                        onClick={clearAll}
                        className="font-semibold text-[#0B4BAA] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB]"
                      >
                        Clear filters
                      </button>
                    </>
                  )}
                </p>
                <div className="flex items-center gap-2.5">
                  <label
                    htmlFor="inv-sort"
                    className="text-sm font-medium text-slate-500"
                  >
                    Sort by
                  </label>
                  <select
                    id="inv-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className={`${inputBase} ${inputOk} !w-auto`}
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="highest">Highest amount</option>
                  </select>
                </div>
              </div>

              {/* table (desktop) */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead>
                    <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3 font-semibold">Date</th>
                      <th className="px-3 py-3 font-semibold">
                        Investor / source
                      </th>
                      <th className="px-3 py-3 font-semibold">Type</th>
                      <th className="px-3 py-3 font-semibold">Payment</th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Amount
                      </th>
                      <th className="px-5 py-3">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map((item) => (
                      <Fragment key={idOf(item)}>
                        <tr className="border-t border-slate-100 transition hover:bg-slate-50">
                          <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                            {dateLabel(item.investmentDate)}
                          </td>
                          <td className="px-3 py-3.5">
                            <p className="font-bold text-slate-800">
                              {item.investorName || "—"}
                            </p>
                            <p className="text-xs text-slate-400">
                              {item.investorContact || "No contact"}
                            </p>
                          </td>
                          <td className="px-3 py-3.5">
                            <span className="rounded-full bg-[#0B4BAA]/10 px-2.5 py-1 text-xs font-semibold text-[#0B4BAA]">
                              {item.investmentType}
                            </span>
                          </td>
                          <td className="px-3 py-3.5">
                            <p className="text-slate-700">
                              {item.paymentMethod || "—"}
                            </p>
                            {item.referenceNumber && (
                              <p
                                className="max-w-[12rem] truncate text-xs text-slate-400"
                                title={item.referenceNumber}
                              >
                                {item.referenceNumber}
                              </p>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3.5 text-right font-bold tabular-nums text-slate-900">
                            {money(item.amount)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3.5 text-right">
                            <button
                              title="View details"
                              aria-label={`View ${item.investorName || "investment"} details`}
                              onClick={() => setViewing(item)}
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB]"
                            >
                              <Eye size={17} />
                            </button>
                            {canEditInv && (
                              <button
                                title="Edit"
                                aria-label={`Edit ${item.investorName || "investment"}`}
                                onClick={() => openEdit(item)}
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-[#0B4BAA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB]"
                              >
                                <Pencil size={17} />
                              </button>
                            )}
                            {canDeleteInv && (
                              <button
                                title="Delete"
                                aria-label={`Delete ${item.investorName || "investment"}`}
                                onClick={() => handleDelete(item)}
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                              >
                                <Trash2 size={17} />
                              </button>
                            )}
                          </td>
                        </tr>
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* cards (mobile) */}
              <div className="divide-y divide-slate-100 md:hidden">
                {pageRows.map((item) => (
                  <div key={idOf(item)} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900">
                          {item.investorName}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {dateLabel(item.investmentDate)} ·{" "}
                          {item.investmentType}
                        </p>
                      </div>
                      <p className="font-bold text-slate-900">
                        {money(item.amount)}
                      </p>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500">
                        {item.paymentMethod}
                        {item.referenceNumber
                          ? ` · ${item.referenceNumber}`
                          : ""}
                      </span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => setViewing(item)}
                          aria-label="View details"
                          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                        >
                          <Eye size={16} />
                        </button>
                        {canEditInv && (
                          <button
                            onClick={() => openEdit(item)}
                            aria-label="Edit"
                            className="rounded-lg p-2 text-[#0B4BAA] hover:bg-[#0B4BAA]/10"
                          >
                            <Pencil size={16} />
                          </button>
                        )}
                        {canDeleteInv && (
                          <button
                            onClick={() => handleDelete(item)}
                            aria-label="Delete"
                            className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 text-sm text-slate-500 sm:flex-row">
                <span>
                  Showing {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, sorted.length)} of{" "}
                  {sorted.length}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage(safePage - 1)}
                    disabled={safePage <= 1}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-600 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="px-1 font-medium text-slate-700">
                    Page {safePage} of {pages}
                  </span>
                  <button
                    onClick={() => setPage(safePage + 1)}
                    disabled={safePage >= pages}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-600 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </Card>
          </Section>
        </>
      )}

      {/* Add / edit */}
      {modalOpen && (
        <Modal
          title={editing ? "Edit investment" : "Add investment"}
          subtitle="Capital received by the business, and how it was paid."
          onClose={() => setModalOpen(false)}
          busy={saving}
          wide
        >
          <form
            onSubmit={handleSubmit}
            noValidate
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
              {saveError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />{" "}
                  {saveError}
                </div>
              )}
              <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                <FormField
                  label="Investor / source name"
                  name="investorName"
                  placeholder="e.g. Owner or Mr. Sharma"
                  autoComplete="off"
                  {...bind("investorName")}
                />
                <FormField
                  label="Contact number"
                  name="investorContact"
                  optional
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  {...bind("investorContact")}
                />
                <FormField
                  label="Investment type"
                  name="investmentType"
                  {...bind("investmentType")}
                >
                  <select
                    id="inv-investmentType"
                    name="investmentType"
                    className={`${inputBase} ${inputOk}`}
                    value={form.investmentType}
                    onChange={onChange}
                  >
                    {INVESTMENT_TYPES.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </FormField>
                <FormField
                  label="Amount (₹)"
                  name="amount"
                  error={errors.amount}
                >
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-slate-400">
                      ₹
                    </span>
                    <input
                      id="inv-amount"
                      name="amount"
                      inputMode="decimal"
                      placeholder="0"
                      value={form.amount}
                      onChange={onChange}
                      aria-invalid={errors.amount ? true : undefined}
                      className={`${inputBase} ${errors.amount ? inputErr : inputOk} pl-8 tabular-nums`}
                    />
                  </div>
                </FormField>
                <FormField
                  label="Investment date"
                  name="investmentDate"
                  type="date"
                  max={todayStr()}
                  {...bind("investmentDate")}
                />
                <FormField
                  label="Payment method"
                  name="paymentMethod"
                  {...bind("paymentMethod")}
                >
                  <select
                    id="inv-paymentMethod"
                    name="paymentMethod"
                    className={`${inputBase} ${inputOk}`}
                    value={form.paymentMethod}
                    onChange={onChange}
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method}>{method}</option>
                    ))}
                  </select>
                </FormField>
                <FormField
                  label="Transaction or cheque reference"
                  name="referenceNumber"
                  optional
                  className="sm:col-span-2"
                  placeholder="UTR, cheque number or transaction ID"
                  {...bind("referenceNumber")}
                />
                <FormField
                  label="Remarks"
                  name="notes"
                  optional
                  className="sm:col-span-2"
                  {...bind("notes")}
                >
                  <textarea
                    id="inv-notes"
                    name="notes"
                    rows={3}
                    className={`${inputBase} ${inputOk} resize-y`}
                    value={form.notes}
                    onChange={onChange}
                    placeholder="Purpose, terms, repayment details or other notes"
                  />
                </FormField>
              </div>
            </div>
            <footer className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#0B4BAA] px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#0B4BAA]/30 transition hover:bg-[#093d8c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editing
                    ? "Update investment"
                    : "Save investment"}
              </button>
            </footer>
          </form>
        </Modal>
      )}

      {/* Details */}
      {viewing && (
        <Modal
          title="Investment details"
          subtitle={viewing.investorName}
          onClose={() => setViewing(null)}
        >
          <div className="flex-1 space-y-1 overflow-y-auto px-6 py-6">
            <div className="mb-3 rounded-xl bg-[#0B4BAA]/10 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0B4BAA]">
                Investment amount
              </p>
              <p className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
                {money(viewing.amount)}
              </p>
            </div>
            {[
              ["Investor / source", viewing.investorName],
              ["Contact", viewing.investorContact],
              ["Investment type", viewing.investmentType],
              ["Date", dateLabel(viewing.investmentDate)],
              ["Payment method", viewing.paymentMethod],
              ["Reference", viewing.referenceNumber],
              ["Remarks", viewing.notes],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex justify-between gap-4 border-b border-slate-100 py-3 text-sm"
              >
                <span className="text-slate-500">{label}</span>
                <span className="max-w-[65%] break-words text-right font-medium text-slate-800">
                  {value || "—"}
                </span>
              </div>
            ))}
          </div>
          <footer className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setViewing(null)}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB]"
            >
              Close
            </button>
            {canEditInv && (
              <button
                type="button"
                onClick={() => {
                  const v = viewing;
                  setViewing(null);
                  openEdit(v);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B4BAA] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#0B4BAA]/30 transition hover:bg-[#093d8c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2CB] focus-visible:ring-offset-2"
              >
                <Pencil size={15} /> Edit investment
              </button>
            )}
          </footer>
        </Modal>
      )}

      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className={`fixed bottom-6 right-6 z-[110] flex max-w-sm items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl ${toast.type === "error" ? "bg-rose-600" : "bg-[#051F4A]"}`}
        >
          {toast.type === "error" ? (
            <AlertCircle size={18} />
          ) : (
            <CheckCircle2 size={18} />
          )}
          {toast.text}
        </div>
      )}
    </div>
  );
}
