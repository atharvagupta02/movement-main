import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import CreateEmployeeForm from "./CreateEmployeeForm";
import { isEmployeeAdmin, getAdminRole } from "../utils/adminCheck";
import { canFeedData, getUserRole, ROLES } from "../utils/roleCheck";

const pd = (e) => e?.personalDetails || {};
const qrValue = (e) => `${window.location.origin}/EmployeeDetails/${e._id}`;
const isActive = (e) => pd(e).status === "Active";

const Icon = ({ d, className = "h-5 w-5" }) => (
  <svg
    className={`${className} shrink-0`}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);

const ICONS = {
  plus: "M12 5v14M5 12h14",
  search: "M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z",
  print:
    "M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5h-2M6 14h12v8H6z",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  lock: "M5 11h14a1 1 0 011 1v8a1 1 0 01-1 1H5a1 1 0 01-1-1v-8a1 1 0 011-1zM8 11V7a4 4 0 118 0v4",
  link: "M10 13a5 5 0 007.07 0l3-3a5 5 0 00-7.07-7.07l-1.5 1.5M14 11a5 5 0 00-7.07 0l-3 3a5 5 0 007.07 7.07l1.5-1.5",
  qr: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 14v3M14 20h3M20 20h1",
  close: "M6 18L18 6M6 6l12 12",
  alert: "M12 8v4M12 16h.01M21 12a9 9 0 11-18 0",
};

const StatusPill = ({ active }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
      active ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
    }`}
  >
    <span
      className={`h-1.5 w-1.5 rounded-full ${
        active ? "bg-emerald-500" : "bg-rose-500"
      }`}
    />
    {active ? "Active" : "Inactive"}
  </span>
);

const IdCard = ({ emp }) => {
  const p = pd(emp);

  return (
    <div
      style={{ width: "85.6mm", height: "54mm" }}
      className="flex flex-col overflow-hidden rounded-[3mm] bg-white shadow-xl ring-1 ring-slate-300"
    >
      <div className="flex items-center justify-between bg-gradient-to-r from-[#0B4BAA] to-[#082F6B] px-[4mm] py-[2.4mm]">
        <span className="text-[3.4mm] font-extrabold tracking-wide text-white">
          MOVEMENT REHAB
        </span>
        <span className="text-[2.2mm] font-semibold tracking-widest text-cyan-200">
          STAFF ID
        </span>
      </div>

      <div className="flex flex-1 items-center gap-[3.5mm] px-[4mm]">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[4.2mm] font-bold leading-tight text-slate-900">
            {p.fullName || "-"}
          </p>

          <p className="truncate text-[2.8mm] text-slate-600">
            {p.qualification || "Staff"}
          </p>

          <p className="mt-[2mm] text-[2.2mm] font-semibold uppercase tracking-wider text-slate-400">
            Employee ID
          </p>

          <p className="text-[4.2mm] font-extrabold tracking-wider text-[#0B4BAA]">
            {p.employeeId || "Pending"}
          </p>

          <p className="mt-[1mm] truncate text-[2.4mm] text-slate-500">
            {p.workingBranch || ""}
          </p>
        </div>

        <div className="shrink-0 rounded-[1.5mm] bg-white p-[1.2mm] ring-1 ring-slate-200">
          <QRCodeSVG
            value={qrValue(emp)}
            level="M"
            style={{ width: "21mm", height: "21mm" }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between bg-[#00C2CB] px-[4mm] py-[1.1mm]">
        <span className="text-[2mm] font-semibold text-[#051F4A]">
          Scan to open staff profile
        </span>

        <span className="text-[2mm] font-semibold text-[#051F4A]">
          {p.contactNumber || ""}
        </span>
      </div>
    </div>
  );
};

const AllEmployee = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [statusFilter, setStatusFilter] = useState("all");
  const [view, setView] = useState("cards");
  const [showEmployeeForm, setShowEmployeeForm] = useState(false);
  const [cardEmp, setCardEmp] = useState(null);
  const [printList, setPrintList] = useState([]);
  const [toast, setToast] = useState("");

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [patients, setPatients] = useState([]);
  const [selectedPatientIds, setSelectedPatientIds] = useState([]);
  const [patientSearch, setPatientSearch] = useState("");
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignError, setAssignError] = useState("");

  const [me, setMe] = useState(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("loginEmployeeData");
      setMe(raw ? JSON.parse(raw) : null);
    } catch {
      setMe(null);
    }
  }, []);

  const isAdmin = useMemo(() => isEmployeeAdmin(me), [me]);

  const isStaff = useMemo(() => getUserRole(me) === ROLES.EMPLOYEE, [me]);
  const canManagePatientAssignment = useMemo(
    () =>
      getUserRole(me) === ROLES.SUPERADMIN ||
      getUserRole(me) === ROLES.FOUNDER ||
      getUserRole(me) === ROLES.EMPLOYEE,
    [me],
  );
  const getToken = () =>
    localStorage.getItem("webapptoken") || localStorage.getItem("token") || "";

  const backendUrl = (import.meta.env.VITE_BACKEND_URL || "").replace(
    /\/+$/,
    "",
  );

  const fetchAllEmployees = async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const token = getToken();

      if (!token) {
        setError("Authentication token not found.");
        setLoading(false);
        return;
      }

      const response = await fetch(
        `${backendUrl}/api/employee/getAllEmployee`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            token,
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const result = await response.json();

      if (!response.ok) {
        setError(result.message || "Could not load the employees.");
        return;
      }

      if (result.success) {
        setEmployees(Array.isArray(result.employees) ? result.employees : []);
      } else {
        setError(result.message || "Could not load the employees.");
      }
    } catch (err) {
      console.error("Error fetching employee data:", err);
      setError(
        "Could not reach the server. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchPatientsForAssignment = async () => {
    if (!isAdmin && !isStaff) return;

    try {
      setAssignError("");

      const token = getToken();

      if (!token) {
        throw new Error("Authentication token not found.");
      }

      const response = await fetch(`${backendUrl}/api/patient/getAllPatient`, {
        headers: {
          "Content-Type": "application/json",
          token,
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch patients");
      }

      setPatients(Array.isArray(data.patients) ? data.patients : []);
    } catch (err) {
      setAssignError(err.message || "Failed to fetch patients");
    }
  };

  const openAssignModal = async (employee = null) => {
    if (!canManagePatientAssignment) return;

    const employeeToAssign = isStaff ? me : employee;

    if (!employeeToAssign?._id) {
      setAssignError("Employee not found");
      return;
    }

    setSelectedEmployee(employeeToAssign);
    setSelectedPatientIds([]);
    setPatientSearch("");
    setAssignError("");
    setShowAssignModal(true);

    await fetchPatientsForAssignment();
  };

  const closeAssignModal = () => {
    setShowAssignModal(false);
    setSelectedEmployee(null);
    setSelectedPatientIds([]);
    setPatientSearch("");
    setAssignError("");
    setAssignLoading(false);
  };

  const getPatientName = (patient) =>
    patient?.personalDetails?.fullName ||
    patient?.personalDetails?.name ||
    patient?.patientDetails?.fullName ||
    patient?.patientDetails?.name ||
    patient?.personalInfo?.fullName ||
    patient?.personalInfo?.name ||
    patient?.fullName ||
    patient?.name ||
    patient?.patientName ||
    patient?.visitorName ||
    "Unnamed Patient";

  const getPatientId = (patient) =>
    patient?.personalDetails?.patientId ||
    patient?.patientDetails?.patientId ||
    patient?.personalInfo?.patientId ||
    patient?.patientId ||
    patient?.registrationNo ||
    patient?._id ||
    "-";

  const getPatientPhone = (patient) =>
    patient?.personalDetails?.contactNumber ||
    patient?.personalDetails?.phone ||
    patient?.patientDetails?.contactNumber ||
    patient?.patientDetails?.phone ||
    patient?.personalInfo?.contactNumber ||
    patient?.contactNumber ||
    patient?.phone ||
    "";

  const togglePatientSelection = (patientId) => {
    setSelectedPatientIds((prev) =>
      prev.includes(patientId)
        ? prev.filter((id) => id !== patientId)
        : [...prev, patientId],
    );
  };

  const assignPatientsToEmployee = async () => {
    if (!canManagePatientAssignment) return;

    if (!selectedPatientIds.length) {
      setAssignError("Please select one patient");
      return;
    }

    if (!isStaff && !selectedEmployee?._id) {
      setAssignError("Employee not found");
      return;
    }

    if (selectedPatientIds.length !== 1) {
      setAssignError("Please select one patient");
      return;
    }

    try {
      setAssignLoading(true);
      setAssignError("");

      const token = getToken();

      if (!token) {
        throw new Error("Authentication token not found.");
      }

      const response = await fetch(
        `${backendUrl}/api/patient/assignEmployees`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            token,
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            patientId: selectedPatientIds[0],
            employeeIds:
              isStaff && !isAdmin ? [me._id] : [selectedEmployee._id],
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to assign patient");
      }

      closeAssignModal();

      setToast(
        isStaff
          ? "Patient assigned successfully"
          : `Patient assigned to ${
              pd(selectedEmployee).fullName || "employee"
            }`,
      );

      setTimeout(() => {
        setToast("");
      }, 2200);
    } catch (err) {
      setAssignError(err.message || "Failed to assign patient");
    } finally {
      setAssignLoading(false);
    }
  };

  useEffect(() => {
    if (!me) return;

    if (!isAdmin) {
      setLoading(false);
      setEmployees([]);
      return;
    }

    fetchAllEmployees();
  }, [me, isAdmin]);

  const nextEmployeeId = useMemo(() => {
    let max = 0;

    employees.forEach((e) => {
      const idStr = pd(e).employeeId || "";

      if (idStr.startsWith("MR-EMP-")) {
        const num = parseInt(idStr.replace("MR-EMP-", ""), 10);

        if (!Number.isNaN(num)) {
          max = Math.max(max, num);
        }
      }
    });

    return `MR-EMP-${String(max + 1).padStart(4, "0")}`;
  }, [employees]);

  const stats = useMemo(
    () => ({
      total: employees.length,
      active: employees.filter(isActive).length,
      inactive: employees.filter((e) => !isActive(e)).length,
      noId: employees.filter((e) => !pd(e).employeeId).length,
    }),
    [employees],
  );

  const filtered = useMemo(() => {
    let list = [...employees];

    const term = searchTerm.trim().toLowerCase();

    if (term) {
      list = list.filter((e) => {
        const p = pd(e);

        return (
          p.fullName?.toLowerCase().includes(term) ||
          String(p.contactNumber || "").includes(term) ||
          p.employeeId?.toLowerCase().includes(term)
        );
      });
    }

    if (statusFilter === "active") {
      list = list.filter(isActive);
    }

    if (statusFilter === "inactive") {
      list = list.filter((e) => !isActive(e));
    }

    list.sort((a, b) => {
      if (sortBy === "name") {
        return (pd(a).fullName || "").localeCompare(pd(b).fullName || "");
      }

      const d = new Date(b.createdAt) - new Date(a.createdAt);

      return sortBy === "newest" ? d : -d;
    });

    return list;
  }, [employees, searchTerm, sortBy, statusFilter]);

  const filteredPatients = useMemo(() => {
    const term = patientSearch.trim().toLowerCase();

    if (!term) return patients;

    return patients.filter((patient) => {
      const name = getPatientName(patient);
      const id = getPatientId(patient);
      const phone = getPatientPhone(patient);

      return (
        String(name).toLowerCase().includes(term) ||
        String(id).toLowerCase().includes(term) ||
        String(phone).toLowerCase().includes(term)
      );
    });
  }, [patients, patientSearch]);

  useEffect(() => {
    const clear = () => setPrintList([]);

    window.addEventListener("afterprint", clear);

    return () => window.removeEventListener("afterprint", clear);
  }, []);

  const printCards = (list) => {
    if (!list.length) return;

    setPrintList(list);

    setTimeout(() => {
      window.print();
    }, 150);
  };

  const printable = filtered.filter((e) => isActive(e) && pd(e).employeeId);

  const flash = (msg) => {
    setToast(msg);

    setTimeout(() => {
      setToast("");
    }, 2200);
  };

  const copyLink = async (emp) => {
    try {
      await navigator.clipboard.writeText(qrValue(emp));
      flash("Profile link copied");
    } catch {
      flash("Could not copy the link");
    }
  };

  useEffect(() => {
    if (!cardEmp) return;

    const onKey = (e) => {
      if (e.key === "Escape") {
        setCardEmp(null);
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [cardEmp]);

  if (!isAdmin) {
    return (
      <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Staff
          </h2>

          <p className="mt-0.5 text-sm text-slate-500">
            Assign patients to yourself.
          </p>
        </div>

        {isStaff && (
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Assign Patient
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Select a patient to assign to yourself.
                </p>
              </div>

              <button
                onClick={() => openAssignModal(me)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B4BAA] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#093d8c]"
              >
                <Icon d={ICONS.plus} className="h-4 w-4" />
                Assign Patient
              </button>
            </div>
          </div>
        )}

        {showAssignModal && selectedEmployee && (
          <div
            className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
            onClick={closeAssignModal}
          >
            <div
              className="w-full max-w-lg rounded-2xl bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Assign Patient
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Select a patient to assign to yourself.
                  </p>
                </div>

                <button
                  onClick={closeAssignModal}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <Icon d={ICONS.close} />
                </button>
              </div>

              <div className="p-5">
                <input
                  type="text"
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                  placeholder="Search patient by name, ID or phone"
                  className="mb-4 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-[#0B4BAA] focus:bg-white focus:ring-4 focus:ring-[#00C2CB]/20"
                />

                <div className="max-h-80 overflow-y-auto rounded-xl border border-slate-200">
                  {filteredPatients.map((patient) => {
                    const patientId = patient?._id;
                    const selected = selectedPatientIds.includes(patientId);

                    return (
                      <button
                        type="button"
                        key={patientId}
                        onClick={() => {
                          setSelectedPatientIds(selected ? [] : [patientId]);
                        }}
                        className={`flex w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 text-left transition last:border-b-0 ${
                          selected
                            ? "bg-[#E6F9FA]"
                            : "bg-white hover:bg-slate-50"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {getPatientName(patient)}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            ID: {getPatientId(patient)}
                          </p>

                          {getPatientPhone(patient) && (
                            <p className="text-xs text-slate-400">
                              {getPatientPhone(patient)}
                            </p>
                          )}
                        </div>

                        <div
                          className={`grid h-5 w-5 shrink-0 place-items-center rounded border ${
                            selected
                              ? "border-[#0B4BAA] bg-[#0B4BAA] text-white"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {selected && (
                            <span className="text-xs font-bold">✓</span>
                          )}
                        </div>
                      </button>
                    );
                  })}

                  {patients.length === 0 && (
                    <div className="px-4 py-8 text-center text-sm text-slate-500">
                      No patients found.
                    </div>
                  )}

                  {patients.length > 0 && filteredPatients.length === 0 && (
                    <div className="px-4 py-8 text-center text-sm text-slate-500">
                      No matching patient found.
                    </div>
                  )}
                </div>

                {assignError && (
                  <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
                    {assignError}
                  </div>
                )}

                <div className="mt-5 flex items-center justify-between gap-3">
                  <p className="text-xs text-slate-500">
                    {selectedPatientIds.length} patient selected
                  </p>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={closeAssignModal}
                      className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={assignPatientsToEmployee}
                      disabled={
                        assignLoading || selectedPatientIds.length !== 1
                      }
                      className="rounded-xl bg-[#0B4BAA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#093d8c] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {assignLoading ? "Assigning..." : "Assign Patient"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Staff management
          </h2>

          <p className="mt-0.5 text-sm text-slate-500">
            Manage your team. Every employee has an ID and a QR code.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => printCards(printable)}
            disabled={!printable.length}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Icon d={ICONS.print} className="h-4 w-4" />
            Print ID cards ({printable.length})
          </button>

          {canFeedData(me) && (
            <button
              onClick={() => setShowEmployeeForm(true)}
              disabled={loading || !!error}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B4BAA] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#093d8c] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Icon d={ICONS.plus} className="h-4 w-4" />
              Create Employee
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {[
          {
            label: "Total staff",
            value: stats.total,
            tone: "text-[#0B4BAA]",
          },
          {
            label: "Active",
            value: stats.active,
            tone: "text-emerald-600",
          },
          {
            label: "Inactive",
            value: stats.inactive,
            tone: "text-rose-600",
          },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5"
          >
            <p className="text-xs font-semibold text-slate-500 sm:text-sm">
              {s.label}
            </p>

            <p
              className={`mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl ${s.tone}`}
            >
              {loading ? "-" : s.value}
            </p>
          </div>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 ring-1 ring-rose-200"
        >
          <Icon d={ICONS.alert} className="h-5 w-5" />

          <span className="flex-1">{error}</span>

          <button
            onClick={fetchAllEmployees}
            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && stats.noId > 0 && (
        <div className="flex items-start gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <Icon d={ICONS.alert} className="mt-0.5 h-5 w-5" />

          <span>
            <b>{stats.noId}</b>{" "}
            {stats.noId === 1 ? "employee has" : "employees have"} no Employee
            ID, so no ID card can be printed.
          </span>
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Icon
            d={ICONS.search}
            className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400"
          />

          <input
            type="text"
            placeholder="Search by name, phone or employee ID"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#0B4BAA] focus:bg-white focus:ring-4 focus:ring-[#00C2CB]/20"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#0B4BAA]"
        >
          <option value="all">All status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#0B4BAA]"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="name">Name A to Z</option>
        </select>

        <div className="flex rounded-xl bg-slate-100 p-1">
          {[
            ["cards", ICONS.grid, "Card view"],
            ["list", ICONS.list, "List view"],
          ].map(([v, icon, label]) => (
            <button
              key={v}
              onClick={() => setView(v)}
              aria-label={label}
              className={`rounded-lg p-2 ${
                view === v
                  ? "bg-white text-[#0B4BAA] shadow-sm"
                  : "text-slate-500"
              }`}
            >
              <Icon d={icon} className="h-[18px] w-[18px]" />
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid animate-pulse gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-60 rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white py-16 text-center shadow-sm ring-1 ring-slate-200">
          <p className="text-lg font-semibold text-slate-700">
            No employees match your filters
          </p>

          <p className="mt-1 text-sm text-slate-400">
            Try changing the filters or search words.
          </p>
        </div>
      ) : view === "cards" ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((entry) => {
            const p = pd(entry);
            const active = isActive(entry);

            return (
              <div
                key={entry._id}
                className="flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div className="flex items-start gap-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#0B4BAA] to-[#082F6B] text-lg font-bold uppercase text-white">
                    {(p.fullName || "?").charAt(0)}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-base font-bold text-slate-900">
                        {p.fullName || "-"}
                      </h3>

                      {getAdminRole(entry) && (
                        <span className="shrink-0 rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                          {getAdminRole(entry)}
                        </span>
                      )}
                    </div>

                    {p.employeeId ? (
                      <span className="mt-1 inline-block rounded-md bg-[#0B4BAA]/10 px-2 py-0.5 text-xs font-bold tracking-wide text-[#0B4BAA]">
                        {p.employeeId}
                      </span>
                    ) : (
                      <span className="mt-1 inline-block rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                        ID pending
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => setCardEmp(entry)}
                    className="shrink-0 rounded-xl border border-slate-200 bg-white p-1.5 hover:border-[#0B4BAA]"
                  >
                    <QRCodeSVG value={qrValue(entry)} size={64} level="M" />
                  </button>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-4 text-sm">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Contact
                    </dt>
                    <dd className="font-medium text-slate-800">
                      {p.contactNumber || "-"}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Experience
                    </dt>
                    <dd className="font-medium text-slate-800">
                      {p.experience ?? 0} yrs
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Qualification
                    </dt>
                    <dd className="font-medium text-slate-800">
                      {p.qualification || "-"}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Branch
                    </dt>
                    <dd className="font-medium text-slate-800">
                      {p.workingBranch || "-"}
                    </dd>
                  </div>
                </dl>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-5">
                  <StatusPill active={active} />

                  <div className="flex flex-wrap items-center gap-1">
                    {canManagePatientAssignment && (
                      <button
                        onClick={() => openAssignModal(entry)}
                        disabled={!active}
                        className="rounded-lg bg-[#0B4BAA] px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-[#093d8c] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Assign Patient
                      </button>
                    )}

                    <button
                      onClick={() => setCardEmp(entry)}
                      className="rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
                    >
                      ID card
                    </button>

                    <Link
                      to={`/EmployeeDetails/${entry._id}`}
                      className="rounded-lg px-3 py-1.5 text-sm font-semibold text-[#0B4BAA] hover:bg-[#E6F9FA]"
                    >
                      View Details →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wider text-slate-400">
                {[
                  "Employee",
                  "ID",
                  "Contact",
                  "Qualification",
                  "Exp.",
                  "Branch",
                  "Status",
                  "QR",
                  "Action",
                ].map((h) => (
                  <th key={h} className="px-4 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filtered.map((entry) => {
                const p = pd(entry);

                return (
                  <tr key={entry._id} className="transition hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-[#0B4BAA]/10 text-xs font-bold uppercase text-[#0B4BAA]">
                          {(p.fullName || "?").charAt(0)}
                        </span>

                        <span className="font-semibold text-slate-800">
                          {p.fullName || "-"}
                        </span>

                        {getAdminRole(entry) && (
                          <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                            {getAdminRole(entry)}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3 font-semibold text-[#0B4BAA]">
                      {p.employeeId || (
                        <span className="text-amber-700">Pending</span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-slate-600">
                      {p.contactNumber || "-"}
                    </td>

                    <td className="px-4 py-3 text-slate-600">
                      {p.qualification || "-"}
                    </td>

                    <td className="px-4 py-3 text-slate-600">
                      {p.experience ?? 0} yrs
                    </td>

                    <td className="px-4 py-3 text-slate-600">
                      {p.workingBranch || "-"}
                    </td>

                    <td className="px-4 py-3">
                      <StatusPill active={isActive(entry)} />
                    </td>

                    <td className="px-4 py-3">
                      <button
                        onClick={() => setCardEmp(entry)}
                        className="rounded-lg p-1.5 text-[#0B4BAA] hover:bg-[#E6F9FA]"
                      >
                        <Icon d={ICONS.qr} />
                      </button>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {canManagePatientAssignment && (
                          <button
                            onClick={() => openAssignModal(entry)}
                            disabled={!isActive(entry)}
                            className="rounded-lg bg-[#0B4BAA] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#093d8c] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Assign Patient
                          </button>
                        )}

                        <Link
                          to={`/EmployeeDetails/${entry._id}`}
                          className="font-semibold text-[#0B4BAA] hover:underline"
                        >
                          View →
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {cardEmp && (
        <div
          className="fixed inset-0 z-[70] overflow-y-auto bg-slate-900/60 backdrop-blur-sm"
          onClick={() => setCardEmp(null)}
        >
          <div className="flex min-h-full items-center justify-center p-4">
            <div
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-5 flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-800">
                  Employee ID card
                </h3>

                <button
                  onClick={() => setCardEmp(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <Icon d={ICONS.close} />
                </button>
              </div>

              <div className="flex justify-center rounded-xl bg-slate-100 p-5">
                <IdCard emp={cardEmp} />
              </div>

              <p className="mt-3 text-center text-xs text-slate-500">
                The QR opens this employee's profile.
              </p>

              <div className="mt-5 flex flex-wrap justify-end gap-3">
                <button
                  onClick={() => copyLink(cardEmp)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Icon d={ICONS.link} className="h-4 w-4" />
                  Copy link
                </button>

                <button
                  onClick={() => printCards([cardEmp])}
                  disabled={!pd(cardEmp).employeeId}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B4BAA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#093d8c] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Icon d={ICONS.print} className="h-4 w-4" />
                  Print card
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAssignModal && selectedEmployee && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          onClick={closeAssignModal}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Assign Patient
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Assign patient to{" "}
                  <span className="font-semibold text-slate-700">
                    {pd(selectedEmployee).fullName}
                  </span>
                </p>
              </div>

              <button
                onClick={closeAssignModal}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <Icon d={ICONS.close} />
              </button>
            </div>

            <div className="p-5">
              <input
                type="text"
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
                placeholder="Search patient by name, ID or phone"
                className="mb-4 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-[#0B4BAA] focus:bg-white focus:ring-4 focus:ring-[#00C2CB]/20"
              />

              <div className="max-h-80 overflow-y-auto rounded-xl border border-slate-200">
                {filteredPatients.map((patient) => {
                  const patientId = patient?._id;
                  const selected = selectedPatientIds.includes(patientId);

                  return (
                    <button
                      type="button"
                      key={patientId}
                      onClick={() => togglePatientSelection(patientId)}
                      className={`flex w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 text-left transition last:border-b-0 ${
                        selected ? "bg-[#E6F9FA]" : "bg-white hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {getPatientName(patient)}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          ID: {getPatientId(patient)}
                        </p>

                        {getPatientPhone(patient) && (
                          <p className="text-xs text-slate-400">
                            {getPatientPhone(patient)}
                          </p>
                        )}
                      </div>

                      <div
                        className={`grid h-5 w-5 shrink-0 place-items-center rounded border ${
                          selected
                            ? "border-[#0B4BAA] bg-[#0B4BAA] text-white"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {selected && (
                          <span className="text-xs font-bold">✓</span>
                        )}
                      </div>
                    </button>
                  );
                })}

                {patients.length === 0 && (
                  <div className="px-4 py-8 text-center text-sm text-slate-500">
                    No patients found.
                  </div>
                )}

                {patients.length > 0 && filteredPatients.length === 0 && (
                  <div className="px-4 py-8 text-center text-sm text-slate-500">
                    No matching patient found.
                  </div>
                )}
              </div>

              {assignError && (
                <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
                  {assignError}
                </div>
              )}

              <div className="mt-5 flex items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  {selectedPatientIds.length} patient selected
                </p>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={closeAssignModal}
                    className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={assignPatientsToEmployee}
                    disabled={assignLoading || selectedPatientIds.length !== 1}
                    className="rounded-xl bg-[#0B4BAA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#093d8c] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {assignLoading ? "Assigning..." : "Assign Patient"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showEmployeeForm && (
        <CreateEmployeeForm
          onClose={() => setShowEmployeeForm(false)}
          lastEmployeeNumber={nextEmployeeId}
          fetchAllEmployees={fetchAllEmployees}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[80] -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      {createPortal(
        <>
          <style>{`
            .print-sheet {
              display: none;
            }

            @page {
              size: A4;
              margin: 0;
            }

            @media print {
              #root {
                display: none !important;
              }

              body {
                padding: 0 !important;
                background: #fff !important;
              }

              .print-sheet {
                display: block !important;
                padding: 10mm;
              }

              .print-sheet * {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
            }
          `}</style>

          <div className="print-sheet">
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, 85.6mm)",
                gap: "6mm",
              }}
            >
              {printList.map((e) => (
                <div key={e._id} style={{ breakInside: "avoid" }}>
                  <IdCard emp={e} />
                </div>
              ))}
            </div>
          </div>
        </>,
        document.body,
      )}
    </div>
  );
};

export default AllEmployee;
