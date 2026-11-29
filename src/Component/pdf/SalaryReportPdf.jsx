// SalaryReportPdf.jsx
import React from "react";
import { PDFDownloadLink, Text, View, StyleSheet } from "@react-pdf/renderer";
import PdfTemplate from "./PdfTemplate";

const reportStyles = StyleSheet.create({
  title: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#0B4BAA",
    textAlign: "center",
    marginBottom: 8,
  },
  metaBox: {
    marginBottom: 12,
    padding: 8,
    borderRadius: 4,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  metaText: {
    fontSize: 8.5,
    color: "#334155",
    marginBottom: 2,
  },
  sheetBox: {
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 4,
    overflow: "hidden",
  },
  sheetHeader: {
    backgroundColor: "#0B4BAA",
    padding: 6,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  sheetHeaderText: {
    fontSize: 8.5,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  tableHead: {
    flexDirection: "row",
    backgroundColor: "#F1F5F9",
    borderBottomWidth: 1,
    borderBottomColor: "#CBD5E1",
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  tableHeadText: {
    fontSize: 8,
    fontWeight: "bold",
    color: "#475569",
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  cell: {
    fontSize: 8,
    color: "#334155",
  },
  sheetFooter: {
    backgroundColor: "#F8FAFC",
    padding: 6,
    alignItems: "flex-end",
  },
  sheetFooterText: {
    fontSize: 8.5,
    fontWeight: "bold",
    color: "#0B4BAA",
  },
});

const SalaryReportPdf = ({ filteredEntries, selectedMonth, selectedYear, totalFiltered, paidTotal, unpaidTotal }) => {
  const monthName = selectedMonth
    ? new Date(0, selectedMonth - 1).toLocaleString("default", { month: "long" })
    : "All Months";

  return (
    <PDFDownloadLink
      document={
        <PdfTemplate showHeader={false}>
          <Text style={reportStyles.title}>Salary Report</Text>

          <View style={reportStyles.metaBox}>
            <Text style={reportStyles.metaText}>Month: {monthName} | Year: {selectedYear || "All Years"}</Text>
            <Text style={reportStyles.metaText}>Total Salary: Rs. {Number(totalFiltered || 0).toLocaleString("en-IN")} | Paid: Rs. {Number(paidTotal || 0).toLocaleString("en-IN")} | Unpaid: Rs. {Number(unpaidTotal || 0).toLocaleString("en-IN")}</Text>
          </View>

          {filteredEntries.length === 0 ? (
            <Text style={{ fontSize: 9, color: "#64748b", textAlign: "center", marginVertical: 20 }}>
              No salary data for this month/year.
            </Text>
          ) : (
            filteredEntries.map((entry) => (
              <View key={entry._id} style={reportStyles.sheetBox}>
                <View style={reportStyles.sheetHeader}>
                  <Text style={reportStyles.sheetHeaderText}>
                    Salary Sheet - {new Date(entry.createdAt).toLocaleDateString("en-IN")}
                  </Text>
                  <Text style={reportStyles.sheetHeaderText}>
                    Total: Rs. {Number(entry.totalSalary || 0).toLocaleString("en-IN")}
                  </Text>
                </View>

                <View style={reportStyles.tableHead}>
                  <Text style={[reportStyles.tableHeadText, { width: "30%" }]}>Name</Text>
                  <Text style={[reportStyles.tableHeadText, { width: "20%" }]}>Role</Text>
                  <Text style={[reportStyles.tableHeadText, { width: "20%" }]}>Month</Text>
                  <Text style={[reportStyles.tableHeadText, { width: "15%" }]}>Salary</Text>
                  <Text style={[reportStyles.tableHeadText, { width: "15%" }]}>Status</Text>
                </View>

                {entry.employees.map((emp, idx) => (
                  <View key={idx} style={reportStyles.row}>
                    <Text style={[reportStyles.cell, { width: "30%" }]}>{emp.name}</Text>
                    <Text style={[reportStyles.cell, { width: "20%" }]}>{emp.role}</Text>
                    <Text style={[reportStyles.cell, { width: "20%" }]}>{emp.month}</Text>
                    <Text style={[reportStyles.cell, { width: "15%" }]}>Rs. {Number(emp.salary || 0).toLocaleString("en-IN")}</Text>
                    <Text style={[reportStyles.cell, { width: "15%", color: emp.paid ? "#16a34a" : "#dc2626" }]}>
                      {emp.paid ? "Paid" : "Unpaid"}
                    </Text>
                  </View>
                ))}
              </View>
            ))
          )}
        </PdfTemplate>
      }
      fileName={`Salary_Report_${selectedMonth || "All"}_${selectedYear || "All"}.pdf`}
    >
      {({ loading }) => (
        <button className="bg-green-600 text-white px-4 py-2 rounded">
          {loading ? "Preparing PDF..." : "Download PDF"}
        </button>
      )}
    </PDFDownloadLink>
  );
};

export default SalaryReportPdf;
