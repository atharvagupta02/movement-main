import mongoose from "mongoose";

const attendanceQrSessionSchema = new mongoose.Schema(
  {
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    action: {
      type: String,
      enum: ["in", "out"],
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    // A five-minute QR can be shared by the team. Each employee can use it
    // only once; the same employee cannot replay the same QR.
    usedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Employee",
      },
    ],
  },
  { timestamps: true },
);

const AttendanceQrSession = mongoose.model(
  "AttendanceQrSession",
  attendanceQrSessionSchema,
);

export default AttendanceQrSession;
