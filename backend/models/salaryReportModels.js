import mongoose from "mongoose";

const employeeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  role: { type: String, required: true },
  // Full Time / Part Time / ... taken from the employee record
  employeeType: { type: String, default: "" },
  month: { type: String, required: true },
  salary: { type: Number, required: true },
  paid: { type: Boolean, default: false },
  paymentMode: { type: String, default: "" },
  paymentDate: { type: Date, default: null },
});

const salaryReportSchema = new mongoose.Schema(
  {
    employees: [employeeSchema],
    totalSalary: { type: Number, required: true },
  },
  {
    timestamps: true,
  },
);

const SalaryReport = mongoose.model("SalaryReport", salaryReportSchema);
export default SalaryReport;
