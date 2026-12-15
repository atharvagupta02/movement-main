import Attendance from "../models/attendanceModel.js";
import Employee from "../models/employeeModels.js";
import Patient from "../models/patientModel.js";
import { istDayRange, startOfIstDay } from "../utils/attendanceDay.js";
import { publicRecord, punchRecord } from "../utils/punch.js";
import { isEmployeeAdmin } from "../utils/adminCheck.js";

const ADMIN_ROLES = ["superadmin", "founder", "cofounder"];

const getAssignedPatientIds = async (req) => {
  if (ADMIN_ROLES.includes(req.userRole)) {
    return null;
  }

  const employee = await Employee.findById(req.id).select(
    "patientLook.patientId",
  );

  if (!employee) {
    return [];
  }

  return employee.patientLook.patientId.map((id) => id.toString());
};

const hasPatientAccess = async (req, patientId) => {
  if (!patientId) {
    return false;
  }

  if (ADMIN_ROLES.includes(req.userRole)) {
    return true;
  }

  const assignedPatientIds = await getAssignedPatientIds(req);

  return assignedPatientIds.includes(patientId.toString());
};

const getAccessiblePatients = async (req) => {
  if (ADMIN_ROLES.includes(req.userRole)) {
    return Patient.find().lean();
  }

  const assignedPatientIds = await getAssignedPatientIds(req);

  if (!assignedPatientIds.length) {
    return [];
  }

  return Patient.find({
    _id: { $in: assignedPatientIds },
  }).lean();
};

export const createAttendance = async (req, res) => {
  try {
    const { patientId, date, status } = req.body;

    if (!patientId || !date || !status) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    // Optional: Clinic or Home Care (left unset when not provided)
    const visitType = ["Clinic", "Home Care"].includes(req.body.visitType)
      ? req.body.visitType
      : undefined;

    const hasAccess = await hasPatientAccess(req, patientId);

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this patient",
      });
    }

    const patient = await Patient.findById(patientId);

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    const at = new Date(`${date}T00:00:00+05:30`);

    if (Number.isNaN(at.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date",
      });
    }

    const { start, end } = istDayRange(at);

    const existing = await Attendance.findOne({
      id: patientId,
      type: "patient",
      date: {
        $gte: start,
        $lt: end,
      },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Attendance already marked for this date",
      });
    }

    const attendance = await Attendance.create({
      id: patientId,
      date: start,
      status,
      type: "patient",
      ...(visitType ? { visitType } : {}),
    });

    const updatePatient = await Patient.findByIdAndUpdate(
      patientId,
      {
        $push: {
          attendance: attendance._id,
        },
      },
      {
        new: true,
      },
    );

    return res.status(201).json({
      success: true,
      message: "Attendance added successfully",
      data: attendance,
      patient: updatePatient,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

export const createEmployeeAttendance = async (req, res) => {
  try {
    const { employeeId, date, status } = req.body;

    const loginEmployeeId = req.id;

    if (!employeeId || !date || !status) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const loginEmployee = await Employee.findById(loginEmployeeId);

    if (!loginEmployee) {
      return res.status(401).json({
        success: false,
        message: "Employee not found",
      });
    }

    if (!isEmployeeAdmin(loginEmployee)) {
      return res.status(403).json({
        success: false,
        message: "Only admin can add employee attendance",
      });
    }

    const employee = await Employee.findById(employeeId);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    const at = new Date(`${date}T00:00:00+05:30`);

    if (Number.isNaN(at.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date",
      });
    }

    const { start, end } = istDayRange(at);

    const existing = await Attendance.findOne({
      id: employeeId,
      type: "employee",
      date: {
        $gte: start,
        $lt: end,
      },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Attendance already marked for this date",
      });
    }

    const attendance = await Attendance.create({
      id: employeeId,
      date: start,
      status,
      type: "employee",
    });

    const updateEmployee = await Employee.findByIdAndUpdate(
      employeeId,
      {
        $push: {
          attendance: attendance._id,
        },
      },
      {
        new: true,
      },
    );

    return res.status(201).json({
      success: true,
      message: "Attendance added successfully",
      data: attendance,
      employee: updateEmployee,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/**
 * POST /api/attendance/selfCheckIn
 */

/**
 * GET /api/attendance/me/today
 */
export const myAttendanceToday = async (req, res) => {
  try {
    const employee = await Employee.findById(req.id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    const { start, end } = istDayRange();

    const attendance = await Attendance.findOne({
      id: employee._id,
      type: "employee",
      date: {
        $gte: start,
        $lt: end,
      },
    });

    const workedMinutes =
      attendance?.inTime && attendance?.outTime
        ? Math.round((attendance.outTime - attendance.inTime) / 60000)
        : null;

    return res.status(200).json({
      success: true,
      employee: {
        employeeId: employee.personalDetails?.employeeId,
        fullName: employee.personalDetails?.fullName,
      },
      totpEnabled: !!employee.totp?.enabled,
      nextAction: !attendance ? "in" : !attendance.outTime ? "out" : "done",
      today: attendance
        ? {
            _id: attendance._id,
            date: attendance.date,
            inTime: attendance.inTime,
            outTime: attendance.outTime,
            late: attendance.late,
            status: attendance.status,
            workedMinutes,
          }
        : null,
    });
  } catch (error) {
    console.error("myAttendanceToday:", error);

    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/**
 * GET /api/attendance/day?date=YYYY-MM-DD
 */
export const employeeAttendanceDay = async (req, res) => {
  try {
    const dateParam = req.query.date;

    const at = dateParam ? new Date(`${dateParam}T00:00:00+05:30`) : new Date();

    if (Number.isNaN(at.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date. Use YYYY-MM-DD.",
      });
    }

    const { start, end } = istDayRange(at);

    const employees = await Employee.find()
      .select(
        "personalDetails.fullName personalDetails.employeeId personalDetails.employeeType personalDetails.contactNumber totp.enabled",
      )
      .lean();

    const records = await Attendance.find({
      type: "employee",
      date: {
        $gte: start,
        $lt: end,
      },
    }).lean();

    const byEmployee = new Map(
      records.map((record) => [String(record.id), record]),
    );

    const roster = employees.map((employee) => {
      const record = byEmployee.get(String(employee._id));

      return {
        employeeId: employee._id,
        code: employee.personalDetails?.employeeId || null,
        name: employee.personalDetails?.fullName || "(unnamed)",
        role: employee.personalDetails?.employeeType || null,
        contactNumber: employee.personalDetails?.contactNumber || "",
        totpEnabled: !!employee.totp?.enabled,
        status: record?.status || null,
        inTime: record?.inTime || null,
        outTime: record?.outTime || null,
        late: record?.late || false,
        source: record ? (record.inTime ? "self" : "admin") : null,
      };
    });

    return res.status(200).json({
      success: true,
      date: start,
      roster,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/**
 * POST /api/attendance/markEmployee
 */
export const markEmployeeAttendance = async (req, res) => {
  try {
    const { employeeId, date, status } = req.body;

    if (!employeeId || !date || !status) {
      return res.status(400).json({
        success: false,
        message: "employeeId, date and status are all required",
      });
    }

    if (!["Present", "Absent", "Leave"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "status must be Present, Absent or Leave",
      });
    }

    const employee = await Employee.findById(employeeId).select("_id").lean();

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    const at = new Date(`${date}T00:00:00+05:30`);

    if (Number.isNaN(at.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date. Use YYYY-MM-DD.",
      });
    }

    const { start, end } = istDayRange(at);

    const existing = await Attendance.findOne({
      id: employeeId,
      type: "employee",
      date: {
        $gte: start,
        $lt: end,
      },
    });

    if (existing?.inTime && req.query.force !== "1") {
      return res.status(409).json({
        success: false,
        code: "HAS_SELF_CHECKIN",
        message:
          "This employee checked in themselves. Re-send with ?force=1 to override the punch.",
        data: existing,
      });
    }

    if (existing) {
      existing.status = status;

      await existing.save();

      return res.status(200).json({
        success: true,
        message: "Attendance updated",
        data: existing,
      });
    }

    const attendance = await Attendance.create({
      id: employeeId,
      date: start,
      status,
      type: "employee",
    });

    await Employee.updateOne(
      {
        _id: employeeId,
      },
      {
        $push: {
          attendance: attendance._id,
        },
      },
    );

    return res.status(201).json({
      success: true,
      message: "Attendance marked",
      data: attendance,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/**
 * GET /api/attendance/month?month=YYYY-MM
 */
export const employeeAttendanceMonth = async (req, res) => {
  try {
    const month = req.query.month;

    if (!/^\d{4}-\d{2}$/.test(month || "")) {
      return res.status(400).json({
        success: false,
        message: "month is required as YYYY-MM",
      });
    }

    const [year, monthIndex] = month.split("-").map(Number);

    if (monthIndex < 1 || monthIndex > 12) {
      return res.status(400).json({
        success: false,
        message: "Invalid month",
      });
    }

    const start = startOfIstDay(new Date(`${month}-01T00:00:00+05:30`));

    const nextMonth =
      monthIndex === 12
        ? `${year + 1}-01`
        : `${year}-${String(monthIndex + 1).padStart(2, "0")}`;

    const end = startOfIstDay(new Date(`${nextMonth}-01T00:00:00+05:30`));

    const employees = await Employee.find()
      .select(
        "personalDetails.fullName personalDetails.employeeId personalDetails.employeeType personalDetails.status",
      )
      .lean();

    const records = await Attendance.find({
      type: "employee",
      date: {
        $gte: start,
        $lt: end,
      },
    }).lean();

    const byEmployee = new Map();

    for (const record of records) {
      const key = String(record.id);

      if (!byEmployee.has(key)) {
        byEmployee.set(key, []);
      }

      byEmployee.get(key).push(record);
    }

    const istDayKey = (date) =>
      new Date(new Date(date).getTime() + 5.5 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0];

    const staff = employees.map((employee) => {
      const mine = byEmployee.get(String(employee._id)) || [];

      const days = {};

      let present = 0;

      let absent = 0;

      let leave = 0;

      let late = 0;

      for (const record of mine) {
        days[istDayKey(record.date)] = {
          status: record.status,
          inTime: record.inTime || null,
          outTime: record.outTime || null,
          late: record.late || false,
          source: record.inTime ? "self" : "admin",
        };

        if (record.status === "Present") {
          present++;
        }

        if (record.status === "Absent") {
          absent++;
        }

        if (record.status === "Leave") {
          leave++;
        }

        if (record.late) {
          late++;
        }
      }

      return {
        employeeId: employee._id,
        code: employee.personalDetails?.employeeId || null,
        name: employee.personalDetails?.fullName || "(unnamed)",
        role: employee.personalDetails?.employeeType || null,
        active: employee.personalDetails?.status !== "Inactive",
        present,
        absent,
        leave,
        late,
        days,
      };
    });

    return res.status(200).json({
      success: true,
      month,
      staff,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/**
 * GET /api/attendance/range?from=YYYY-MM-DD&to=YYYY-MM-DD
 * Returns the same employee summary structure as the monthly report for any date range.
 */
export const employeeAttendanceRange = async (req, res) => {
  try {
    const { from, to } = req.query;
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(from || "") ||
      !/^\d{4}-\d{2}-\d{2}$/.test(to || "") ||
      from > to
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Provide a valid from and to date (YYYY-MM-DD).",
        });
    }

    const start = startOfIstDay(new Date(`${from}T00:00:00+05:30`));
    const lastDay = startOfIstDay(new Date(`${to}T00:00:00+05:30`));
    const end = new Date(lastDay.getTime() + 24 * 60 * 60 * 1000);

    const [employees, records] = await Promise.all([
      Employee.find()
        .select(
          "personalDetails.fullName personalDetails.employeeId personalDetails.employeeType personalDetails.status",
        )
        .lean(),
      Attendance.find({
        type: "employee",
        date: { $gte: start, $lt: end },
      }).lean(),
    ]);

    const byEmployee = new Map();
    for (const record of records) {
      const key = String(record.id);
      if (!byEmployee.has(key)) byEmployee.set(key, []);
      byEmployee.get(key).push(record);
    }

    const istDayKey = (value) =>
      new Date(new Date(value).getTime() + 5.5 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
    const staff = employees.map((employee) => {
      const days = {};
      let present = 0,
        absent = 0,
        leave = 0,
        late = 0;
      for (const record of byEmployee.get(String(employee._id)) || []) {
        days[istDayKey(record.date)] = {
          status: record.status,
          inTime: record.inTime || null,
          outTime: record.outTime || null,
          late: !!record.late,
          source: record.inTime ? "self" : "admin",
        };
        if (record.status === "Present") present++;
        if (record.status === "Absent") absent++;
        if (record.status === "Leave") leave++;
        if (record.late) late++;
      }
      return {
        employeeId: employee._id,
        code: employee.personalDetails?.employeeId || null,
        name: employee.personalDetails?.fullName || "(unnamed)",
        role: employee.personalDetails?.employeeType || null,
        active: employee.personalDetails?.status !== "Inactive",
        present,
        absent,
        leave,
        late,
        days,
      };
    });

    return res.status(200).json({ success: true, from, to, staff });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};

// ---------------------------------------------------------
// PATIENT ATTENDANCE REPORTS
// ---------------------------------------------------------

const getPatientDetails = (patient) => {
  const details = patient.personalDetails || {};

  return {
    code: details.patientId || patient.patientId || patient.code || null,

    name:
      details.name ||
      details.fullName ||
      patient.patientName ||
      patient.name ||
      "Unnamed patient",

    contactNumber:
      details.contactNumber || patient.contactNumber || patient.phone || "",
  };
};

const buildPatientReports = (patients, records) => {
  const byPatient = new Map();

  for (const record of records) {
    const key = String(record.id);

    if (!byPatient.has(key)) {
      byPatient.set(key, []);
    }

    byPatient.get(key).push(record);
  }

  return patients.map((patient) => {
    const details = getPatientDetails(patient);

    const mine = byPatient.get(String(patient._id)) || [];

    const days = {};

    let present = 0;

    let absent = 0;

    let leave = 0;

    for (const record of mine) {
      const dayKey = new Date(
        new Date(record.date).getTime() + 5.5 * 60 * 60 * 1000,
      )
        .toISOString()
        .slice(0, 10);

      days[dayKey] = {
        status: record.status,
        attendanceId: record._id,
      };

      if (record.status === "Present") {
        present++;
      }

      if (record.status === "Absent") {
        absent++;
      }

      if (record.status === "Leave") {
        leave++;
      }
    }

    return {
      patientId: patient._id,
      ...details,
      present,
      absent,
      leave,
      totalMarked: present + absent + leave,
      days,
    };
  });
};

/**
 * GET /api/attendance/patients/day?date=YYYY-MM-DD
 */
export const patientAttendanceDay = async (req, res) => {
  try {
    const dateParam = req.query.date;

    const at = dateParam ? new Date(`${dateParam}T00:00:00+05:30`) : new Date();

    if (Number.isNaN(at.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date. Use YYYY-MM-DD.",
      });
    }

    const { start, end } = istDayRange(at);

    const patients = await getAccessiblePatients(req);

    const patientIds = patients.map((patient) => patient._id);

    const records = patientIds.length
      ? await Attendance.find({
          type: "patient",
          id: {
            $in: patientIds,
          },
          date: {
            $gte: start,
            $lt: end,
          },
        }).lean()
      : [];

    const byPatient = new Map(
      records.map((record) => [String(record.id), record]),
    );

    const roster = patients.map((patient) => {
      const details = getPatientDetails(patient);

      const record = byPatient.get(String(patient._id));

      return {
        patientId: patient._id,
        ...details,
        status: record?.status || null,
        visitType: record?.visitType || null,
        attendanceId: record?._id || null,
        date: record?.date || start,
      };
    });

    return res.status(200).json({
      success: true,
      date: start,
      totalPatients: roster.length,
      present: roster.filter((row) => row.status === "Present").length,
      absent: roster.filter((row) => row.status === "Absent").length,
      leave: roster.filter((row) => row.status === "Leave").length,
      notMarked: roster.filter((row) => !row.status).length,
      roster,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/**
 * GET /api/attendance/patients/month?month=YYYY-MM
 */
export const patientAttendanceMonth = async (req, res) => {
  try {
    const month = req.query.month;

    if (!/^\d{4}-\d{2}$/.test(month || "")) {
      return res.status(400).json({
        success: false,
        message: "month is required as YYYY-MM",
      });
    }

    const [year, monthIndex] = month.split("-").map(Number);

    if (monthIndex < 1 || monthIndex > 12) {
      return res.status(400).json({
        success: false,
        message: "Invalid month",
      });
    }

    const start = startOfIstDay(new Date(`${month}-01T00:00:00+05:30`));

    const nextMonth =
      monthIndex === 12
        ? `${year + 1}-01`
        : `${year}-${String(monthIndex + 1).padStart(2, "0")}`;

    const end = startOfIstDay(new Date(`${nextMonth}-01T00:00:00+05:30`));

    const patients = await getAccessiblePatients(req);

    const patientIds = patients.map((patient) => patient._id);

    const records = patientIds.length
      ? await Attendance.find({
          type: "patient",
          id: {
            $in: patientIds,
          },
          date: {
            $gte: start,
            $lt: end,
          },
        }).lean()
      : [];

    const patientsReport = buildPatientReports(patients, records);

    return res.status(200).json({
      success: true,
      month,
      totalPatients: patientsReport.length,
      patients: patientsReport,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

/**
 * GET /api/attendance/patients/range?from=YYYY-MM-DD&to=YYYY-MM-DD
 */
export const patientAttendanceRange = async (req, res) => {
  try {
    const { from, to } = req.query;
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(from || "") ||
      !/^\d{4}-\d{2}-\d{2}$/.test(to || "") ||
      from > to
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Provide a valid from and to date (YYYY-MM-DD).",
        });
    }
    const start = startOfIstDay(new Date(`${from}T00:00:00+05:30`));
    const lastDay = startOfIstDay(new Date(`${to}T00:00:00+05:30`));
    const end = new Date(lastDay.getTime() + 24 * 60 * 60 * 1000);
    const patients = await getAccessiblePatients(req);
    const patientIds = patients.map((patient) => patient._id);
    const records = patientIds.length
      ? await Attendance.find({
          type: "patient",
          id: { $in: patientIds },
          date: { $gte: start, $lt: end },
        }).lean()
      : [];
    const patientsReport = buildPatientReports(patients, records);
    return res
      .status(200)
      .json({
        success: true,
        from,
        to,
        totalPatients: patientsReport.length,
        patients: patientsReport,
      });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};

/**
 * GET /api/attendance/patients/year?year=YYYY
 */
export const patientAttendanceYear = async (req, res) => {
  try {
    const year = req.query.year;

    if (!/^\d{4}$/.test(year || "")) {
      return res.status(400).json({
        success: false,
        message: "year is required as YYYY",
      });
    }

    const numericYear = Number(year);

    if (numericYear < 2000 || numericYear > 2100) {
      return res.status(400).json({
        success: false,
        message: "Invalid year",
      });
    }

    const start = startOfIstDay(new Date(`${year}-01-01T00:00:00+05:30`));

    const end = startOfIstDay(
      new Date(`${numericYear + 1}-01-01T00:00:00+05:30`),
    );

    const patients = await getAccessiblePatients(req);

    const patientIds = patients.map((patient) => patient._id);

    const records = patientIds.length
      ? await Attendance.find({
          type: "patient",
          id: {
            $in: patientIds,
          },
          date: {
            $gte: start,
            $lt: end,
          },
        }).lean()
      : [];

    const patientsReport = buildPatientReports(patients, records);

    return res.status(200).json({
      success: true,
      year,
      totalPatients: patientsReport.length,
      patients: patientsReport,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};
