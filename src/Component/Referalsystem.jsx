import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "doctor_referral_partners_v1";
const PAGE_SIZE = 10;

const today = () => new Date().toISOString().slice(0, 10);
const money = (value) =>
  `₹${(Number(value) || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const clean = (value) => String(value || "").trim();

const PAYMENT_STATUSES = ["Unpaid", "Partially Paid", "Paid"];

const statusBadge = {
  Paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "Partially Paid": "bg-amber-50 text-amber-700 ring-amber-200",
  Unpaid: "bg-rose-50 text-rose-700 ring-rose-200",
};

const formatDate = (value) =>
  value ? new Date(`${value}T00:00:00`).toLocaleDateString("en-GB") : "—";

const EMPTY_FORM = {
  doctorName: "",
  clinicName: "",
  address: "",
  phone: "",
  commissionPercent: "0",
  leadsGiven: "0",
  revenueGenerated: "0",
  notes: "",
  joinedDate: today(),
  paymentStatus: "Unpaid",
  paymentDate: "",
  paymentRemark: "",
};

const readRecords = () => {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

const writeRecords = (records) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
};

const Field = ({ label, children, optional = false }) => (
  <label className="block">
    <span className="mb-1.5 block text-sm font-semibold text-slate-700">
      {label}{" "}
      {optional && (
        <span className="font-normal text-slate-400">(Optional)</span>
      )}
    </span>
    {children}
  </label>
);

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-cyan-500/15";

function DoctorForm({ initial, onClose, onSave }) {
  const [form, setForm] = useState({ ...EMPTY_FORM, ...(initial || {}) });
  const [error, setError] = useState("");

  const update = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = (event) => {
    event.preventDefault();
    setError("");
    if (!clean(form.doctorName))
      return setError("Please enter the doctor's name.");
    if (form.phone && !/^\d{10}$/.test(form.phone)) {
      return setError("Enter a valid 10-digit mobile number.");
    }
    const percent = Number(form.commissionPercent);
    const leads = Number(form.leadsGiven);
    const revenue = Number(form.revenueGenerated);
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
      return setError("Commission percentage must be between 0 and 100.");
    }
    if (!Number.isInteger(leads) || leads < 0) {
      return setError(
        "Leads must be a whole number greater than or equal to 0.",
      );
    }
    if (!Number.isFinite(revenue) || revenue < 0) {
      return setError("Revenue must be zero or greater.");
    }
    const paying =
      form.paymentStatus === "Paid" || form.paymentStatus === "Partially Paid";
    if (paying && !form.paymentDate) {
      return setError(
        "Select the payment date for a Paid or Partially Paid commission.",
      );
    }
    if (form.paymentDate && form.paymentDate > today()) {
      return setError("Payment date cannot be in the future.");
    }
    onSave({
      ...form,
      paymentDate: form.paymentStatus === "Unpaid" ? "" : form.paymentDate,
      paymentRemark: clean(form.paymentRemark),
      doctorName: clean(form.doctorName),
      clinicName: clean(form.clinicName),
      address: clean(form.address),
      phone: clean(form.phone),
      notes: clean(form.notes),
      commissionPercent: percent,
      leadsGiven: leads,
      revenueGenerated: revenue,
      joinedDate: form.joinedDate || today(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="bg-gradient-to-r from-blue-800 to-slate-950 px-6 py-5 text-white">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">
                {initial
                  ? "Edit doctor referral partner"
                  : "Add doctor referral partner"}
              </h2>
              <p className="mt-1 text-sm text-blue-100">
                Record doctor details, leads and commission separately.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3 py-1 text-xl text-white/80 hover:bg-white/10"
              aria-label="Close"
            >
              ×
            </button>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-5 overflow-y-auto p-6">
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Doctor name *">
              <input
                className={inputClass}
                value={form.doctorName}
                onChange={(e) => update("doctorName", e.target.value)}
                placeholder="Dr. Full Name"
                autoFocus
              />
            </Field>
            <Field label="Clinic / hospital name" optional>
              <input
                className={inputClass}
                value={form.clinicName}
                onChange={(e) => update("clinicName", e.target.value)}
                placeholder="Clinic or hospital"
              />
            </Field>
            <Field label="Mobile number" optional>
              <input
                className={inputClass}
                inputMode="numeric"
                maxLength={10}
                value={form.phone}
                onChange={(e) =>
                  /^\d*$/.test(e.target.value) &&
                  update("phone", e.target.value)
                }
                placeholder="10-digit mobile number"
              />
            </Field>
            <Field label="Joining / first contact date">
              <input
                className={inputClass}
                type="date"
                max={today()}
                value={form.joinedDate}
                onChange={(e) => update("joinedDate", e.target.value)}
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Doctor / clinic address" optional>
                <textarea
                  className={inputClass}
                  rows={2}
                  value={form.address}
                  onChange={(e) => update("address", e.target.value)}
                  placeholder="Complete address"
                />
              </Field>
            </div>
          </div>

          <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-blue-900">
              Referral & commission details
            </h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Total leads given">
                <input
                  className={inputClass}
                  type="number"
                  min="0"
                  step="1"
                  value={form.leadsGiven}
                  onChange={(e) => update("leadsGiven", e.target.value)}
                />
              </Field>
              <Field label="Commission (%)">
                <input
                  className={inputClass}
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={form.commissionPercent}
                  onChange={(e) => update("commissionPercent", e.target.value)}
                />
              </Field>
              <Field label="Revenue generated (₹)">
                <input
                  className={inputClass}
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.revenueGenerated}
                  onChange={(e) => update("revenueGenerated", e.target.value)}
                />
              </Field>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Commission payable is calculated as Revenue Generated × Commission
              %.
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-emerald-900">
              Commission payment
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Payment status">
                <select
                  className={inputClass}
                  value={form.paymentStatus}
                  onChange={(e) => update("paymentStatus", e.target.value)}
                >
                  {PAYMENT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label="Payment date"
                optional={form.paymentStatus === "Unpaid"}
              >
                <input
                  className={inputClass}
                  type="date"
                  max={today()}
                  value={form.paymentDate}
                  disabled={form.paymentStatus === "Unpaid"}
                  onChange={(e) => update("paymentDate", e.target.value)}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Remark" optional>
                  <textarea
                    className={inputClass}
                    rows={2}
                    value={form.paymentRemark}
                    onChange={(e) => update("paymentRemark", e.target.value)}
                    placeholder="e.g. Paid by UPI, balance pending next month"
                  />
                </Field>
              </div>
            </div>
          </div>

          <Field label="Notes" optional>
            <textarea
              className={inputClass}
              rows={2}
              value={form.notes}
              onChange={(e) => update("notes", e.target.value)}
              placeholder="Any additional information"
            />
          </Field>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              {initial ? "Save changes" : "Add doctor"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function StatCard({ title, value, hint }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <p className="text-sm font-semibold text-slate-500">{title}</p>
      <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
    </div>
  );
}

export default function Referalsystem() {
  const [doctors, setDoctors] = useState(() => readRecords());
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("leads");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState("");

  useEffect(() => {
    writeRecords(doctors);
  }, [doctors]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const result = doctors.filter((doctor) =>
      `${doctor.doctorName} ${doctor.clinicName} ${doctor.address} ${doctor.phone}`
        .toLowerCase()
        .includes(q),
    );
    result.sort((a, b) => {
      if (sort === "name") return a.doctorName.localeCompare(b.doctorName);
      if (sort === "commission") return commissionDue(b) - commissionDue(a);
      return Number(b.leadsGiven || 0) - Number(a.leadsGiven || 0);
    });
    return result;
  }, [doctors, search, sort]);

  const totals = useMemo(
    () => ({
      doctors: doctors.length,
      leads: doctors.reduce(
        (sum, item) => sum + (Number(item.leadsGiven) || 0),
        0,
      ),
      revenue: doctors.reduce(
        (sum, item) => sum + (Number(item.revenueGenerated) || 0),
        0,
      ),
      commission: doctors.reduce((sum, item) => sum + commissionDue(item), 0),
    }),
    [doctors],
  );

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  function saveDoctor(payload) {
    if (editing) {
      setDoctors((current) =>
        current.map((item) =>
          item.id === editing.id
            ? { ...payload, id: editing.id, createdAt: editing.createdAt }
            : item,
        ),
      );
      setToast("Doctor details updated.");
    } else {
      const created = {
        ...payload,
        id: `doctor_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
      };
      setDoctors((current) => [created, ...current]);
      setToast("Doctor referral partner added.");
    }
    setFormOpen(false);
    setEditing(null);
  }

  function deleteDoctor(doctor) {
    if (
      !window.confirm(
        `Delete ${doctor.doctorName} from doctor referral partners?`,
      )
    )
      return;
    setDoctors((current) => current.filter((item) => item.id !== doctor.id));
    setToast("Doctor deleted.");
  }

  function exportCsv() {
    const columns = [
      ["Doctor Name", "doctorName"],
      ["Clinic / Hospital", "clinicName"],
      ["Address", "address"],
      ["Phone", "phone"],
      ["Date Added", "joinedDate"],
      ["Total Leads", "leadsGiven"],
      ["Commission %", "commissionPercent"],
      ["Revenue Generated", "revenueGenerated"],
      ["Commission Payable", "commission"],
      ["Payment Status", "paymentStatus"],
      ["Payment Date", "paymentDate"],
      ["Payment Remark", "paymentRemark"],
      ["Notes", "notes"],
    ];
    const rows = filtered.map((doctor) =>
      columns.map(([, key]) =>
        key === "commission"
          ? commissionDue(doctor)
          : key === "paymentStatus"
            ? doctor.paymentStatus || "Unpaid"
            : (doctor[key] ?? ""),
      ),
    );
    const csv = [columns.map(([label]) => label), ...rows]
      .map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","),
      )
      .join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `Doctor_Referrals_${today()}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
            Referral management
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
            Doctor Referrals
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage doctor referral partners, leads and commission. No
            patient-level records.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportCsv}
            disabled={!filtered.length}
            className="rounded-xl border border-emerald-600 px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-40"
          >
            Export CSV
          </button>
          <button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-800"
          >
            + Add Doctor
          </button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Doctor partners"
          value={totals.doctors}
          hint="Total registered referring doctors"
        />
        <StatCard
          title="Total leads given"
          value={totals.leads.toLocaleString("en-IN")}
          hint="Combined leads from all doctors"
        />
        <StatCard
          title="Revenue generated"
          value={money(totals.revenue)}
          hint="Combined revenue attributed to doctors"
        />
        <StatCard
          title="Commission payable"
          value={money(totals.commission)}
          hint="Calculated from each doctor's rate"
        />
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-slate-900">
              Doctor referral partners
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Each doctor has an independent lead count, address and commission
              rate.
            </p>
          </div>
          <span className="text-sm font-semibold text-slate-500">
            {filtered.length} doctor{filtered.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_200px]">
          <input
            className={inputClass}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search doctor, clinic, address or phone..."
          />
          <select
            className={inputClass}
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="leads">Sort: Most leads</option>
            <option value="commission">Sort: Highest commission</option>
            <option value="name">Sort: Doctor name</option>
          </select>
        </div>

        {visible.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 px-5 py-14 text-center">
            <div className="text-3xl">🩺</div>
            <h3 className="mt-3 font-bold text-slate-800">
              {doctors.length
                ? "No matching doctors"
                : "No doctor referral partners yet"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Add a doctor to start tracking referral leads and commission.
            </p>
            {!doctors.length && (
              <button
                onClick={() => setFormOpen(true)}
                className="mt-4 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                + Add Doctor
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1350px] text-left text-sm">
                <thead>
                  <tr className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <th className="rounded-l-lg px-4 py-3">Doctor</th>
                    <th className="px-4 py-3">Address / Clinic</th>
                    <th className="px-4 py-3 text-right">Leads given</th>
                    <th className="px-4 py-3 text-right">Commission %</th>
                    <th className="px-4 py-3 text-right">Revenue</th>
                    <th className="px-4 py-3 text-right">Commission payable</th>
                    <th className="px-4 py-3">Payment status</th>
                    <th className="px-4 py-3">Payment date</th>
                    <th className="px-4 py-3">Remark</th>
                    <th className="rounded-r-lg px-4 py-3 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((doctor) => (
                    <tr
                      key={doctor.id}
                      className="border-b border-slate-100 last:border-0 hover:bg-slate-50/70"
                    >
                      <td className="px-4 py-4">
                        <p className="font-bold text-slate-900">
                          {doctor.doctorName}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {doctor.phone || "No phone added"}
                        </p>
                      </td>
                      <td className="max-w-[260px] px-4 py-4">
                        <p className="font-semibold text-slate-700">
                          {doctor.clinicName || "—"}
                        </p>
                        <p className="mt-0.5 whitespace-normal text-xs text-slate-500">
                          {doctor.address || "Address not added"}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-right font-bold tabular-nums text-slate-900">
                        {Number(doctor.leadsGiven || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-4 text-right tabular-nums text-slate-700">
                        {Number(doctor.commissionPercent || 0)}%
                      </td>
                      <td className="px-4 py-4 text-right tabular-nums text-slate-700">
                        {money(doctor.revenueGenerated)}
                      </td>
                      <td className="px-4 py-4 text-right font-bold tabular-nums text-emerald-700">
                        {money(commissionDue(doctor))}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${statusBadge[doctor.paymentStatus || "Unpaid"]}`}
                        >
                          {doctor.paymentStatus || "Unpaid"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-slate-700">
                        {formatDate(doctor.paymentDate)}
                      </td>
                      <td className="max-w-[220px] whitespace-normal px-4 py-4 text-xs text-slate-600">
                        {doctor.paymentRemark || "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-right">
                        <button
                          onClick={() => {
                            setEditing(doctor);
                            setFormOpen(true);
                          }}
                          className="rounded-lg px-2.5 py-1.5 font-semibold text-blue-700 hover:bg-blue-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteDoctor(doctor)}
                          className="rounded-lg px-2.5 py-1.5 font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
              <span>
                Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                {Math.min(currentPage * PAGE_SIZE, filtered.length)} of{" "}
                {filtered.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="px-2 font-semibold text-slate-700">
                  Page {currentPage} of {pages}
                </span>
                <button
                  disabled={currentPage >= pages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <p className="text-xs text-slate-400">
        Data is saved in this browser on this device using local storage.
        Commission = revenue generated × commission percentage.
      </p>

      {formOpen && (
        <DoctorForm
          initial={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSave={saveDoctor}
        />
      )}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-[60] rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function commissionDue(doctor) {
  return (
    ((Number(doctor.revenueGenerated) || 0) *
      (Number(doctor.commissionPercent) || 0)) /
    100
  );
}
