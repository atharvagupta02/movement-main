import Attendance from "../models/attendanceModel.js";
import { startOfIstDay } from "../utils/attendanceDay.js";
import { GRACE_MINUTES, SHIFT_START_MINUTES } from "../utils/punch.js";

const istDayKey = (date) =>
  new Date(new Date(date).getTime() + 5.5 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];

const serverError = (res, label, error) => {
  console.error(`${label}:`, error);
  return res.status(500).json({
    success: false,
    message: "Server error",
    error: error.message,
  });
};

export const myAttendanceMonth = async (req, res) => {
  try {
    const month =
      req.query.month ||
      new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 7);

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return res
        .status(400)
        .json({ success: false, message: "month must be YYYY-MM" });
    }

    const [year, monthIndex] = month.split("-").map(Number);
    const nextMonth =
      monthIndex === 12
        ? `${year + 1}-01`
        : `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
    const start = startOfIstDay(new Date(`${month}-01T00:00:00+05:30`));
    const end = startOfIstDay(new Date(`${nextMonth}-01T00:00:00+05:30`));

    const records = await Attendance.find({
      id: req.id,
      type: "employee",
      date: { $gte: start, $lt: end },
    })
      .sort({ date: -1 })
      .lean();

    const days = {};
    const counts = { present: 0, absent: 0, leave: 0, late: 0 };
    for (const record of records) {
      days[istDayKey(record.date)] = {
        status: record.status,
        inTime: record.inTime || null,
        outTime: record.outTime || null,
        late: !!record.late,
        source: record.inTime ? "self" : "admin",
      };
      if (record.status === "Present") counts.present += 1;
      if (record.status === "Absent") counts.absent += 1;
      if (record.status === "Leave") counts.leave += 1;
      if (record.late) counts.late += 1;
    }

    return res.status(200).json({
      success: true,
      month,
      days,
      counts,
      shift: {
        startMinutes: SHIFT_START_MINUTES,
        graceMinutes: GRACE_MINUTES,
      },
    });
  } catch (error) {
    return serverError(res, "myAttendanceMonth", error);
  }
};
