// // import { View, Text, StyleSheet } from "@react-pdf/renderer";
// // import PdfTemplate from "./PdfTemplate";

// // const styles = StyleSheet.create({
// //   section: {
// //     marginBottom: 16,
// //   },
// //   title: {
// //     fontSize: 14,
// //     fontWeight: "bold",
// //     marginBottom: 10,
// //   },

// //   grid: {
// //     flexDirection: "row",
// //     flexWrap: "wrap",
// //   },
// //   col: {
// //     width: "50%",
// //     marginBottom: 4,
// //   },
// //   row: {
// //     fontSize: 11,
// //     marginBottom: 3,
// //   },
// //   label: {
// //     fontWeight: "bold",
// //   },
// //   infoRow: {
// //     marginBottom: 6,
// //   },

// //   table: {
// //     borderWidth: 1,
// //     borderColor: "#000",
// //     marginTop: 10,
// //   },

// //   tableRow: {
// //     flexDirection: "row",
// //   },

// //   cellHeader: {
// //     flex: 1,
// //     borderWidth: 1,
// //     padding: 6,
// //     fontWeight: "bold",
// //     backgroundColor: "#eee",
// //   },

// //   cell: {
// //     flex: 1,
// //     borderWidth: 1,
// //     padding: 6,
// //   },
// //   summaryRow: {
// //     flexDirection: "row",
// //     backgroundColor: "#f5f5f5",
// //   },

// //   summaryCell: {
// //     flex: 1,
// //     borderWidth: 1,
// //     padding: 6,
// //     fontWeight: "bold",
// //   },
// // });

// // const PdfAttendanceContent = ({ attendance, patient }) => {
// //   // console.log("att", attendance);
// //   // console.log("patient", patient);
// //   const totalDays = attendance?.length || 0;

// //   const presentCount = attendance.filter(
// //     (item) => item?.status === "Present"
// //   ).length;

// //   const absentCount = attendance.filter(
// //     (item) => item?.status === "Absent"
// //   ).length;

// //   return (
// //     <PdfTemplate showHeader={false}>
// //       <View wrap>
// //         <View style={styles.section}>
// //           <Text style={styles.title}>Patient Details</Text>

// //           <View style={styles.grid}>
// //             <View style={styles.col}>
// //               <Text style={styles.row}>
// //                 <Text style={styles.label}>Patient ID:</Text>{" "}
// //                 {patient.patientId}
// //               </Text>
// //             </View>
// //             <View style={styles.col}>
// //               <Text style={styles.row}>
// //                 <Text style={styles.label}>Name:</Text> {patient.name}
// //               </Text>
// //             </View>
// //             <View style={styles.col}>
// //               <Text style={styles.row}>
// //                 <Text style={styles.label}>Age:</Text> {patient.age}
// //               </Text>
// //             </View>
// //             <View style={styles.col}>
// //               <Text style={styles.row}>
// //                 <Text style={styles.label}>Gender:</Text> {patient.gender}
// //               </Text>
// //             </View>
// //             <View style={styles.col}>
// //               <Text style={styles.row}>
// //                 <Text style={styles.label}>Contact:</Text>{" "}
// //                 {patient.contactNumber}
// //               </Text>
// //             </View>
// //             <View style={styles.col}>
// //               <Text style={styles.row}>
// //                 <Text style={styles.label}>Address:</Text> {patient.address}
// //               </Text>
// //             </View>
// //             <View style={{ width: "100%" }}>
// //               <Text style={styles.row}>
// //                 <Text style={styles.label}>Chief Complaint:</Text>{" "}
// //                 {patient.chiefComplaint}
// //               </Text>
// //             </View>
// //           </View>
// //         </View>
// //         <Text style={styles.title}>Attendance Report</Text>
// //         <View style={styles.table}>
// //           {/* Header */}
// //           <View style={styles.tableRow}>
// //             <Text style={styles.cellHeader}>Date</Text>
// //             <Text style={styles.cellHeader}>Status</Text>
// //           </View>

// //           {/* Rows */}
// //           {attendance.map((item, index) => (
// //             <View key={index} style={styles.tableRow} wrap={false}>
// //               <Text style={styles.cell}>
// //                 {new Date(item?.date).toLocaleDateString("en-IN")}
// //               </Text>
// //               <Text style={styles.cell}>{item?.status}</Text>
// //             </View>
// //           ))}

// //           {/* Summary Row */}
// //           <View style={styles.summaryRow}>
// //             <Text style={styles.summaryCell}>Total Days: {totalDays}</Text>
// //             <Text style={styles.summaryCell}>
// //               Present: {presentCount} | Absent: {absentCount}
// //             </Text>
// //           </View>
// //         </View>
// //       </View>
// //     </PdfTemplate>
// //   );
// // };

// // export default PdfAttendanceContent;

// import { View, Text, StyleSheet } from "@react-pdf/renderer";

// const BLUE = "#0B4BAA";
// const CYAN = "#00C2CB";
// const NAVY = "#092A59";
// const INK = "#14302E";
// const MUTED = "#5F7573";
// const LINE = "#DCE6E4";
// const HEAD = "#E8F0FB";
// const WHITE = "#FFFFFF";

// const styles = StyleSheet.create({
//   container: {
//     width: "100%",
//   },

//   eyebrow: {
//     fontSize: 7,
//     fontWeight: "bold",
//     color: BLUE,
//     letterSpacing: 1.5,
//     marginBottom: 6,
//   },

//   title: {
//     fontSize: 20,
//     fontWeight: "bold",
//     color: NAVY,
//     marginBottom: 5,
//   },

//   subtitle: {
//     fontSize: 8,
//     color: MUTED,
//     lineHeight: 1.5,
//     marginBottom: 17,
//   },

//   sectionHeading: {
//     fontSize: 9,
//     fontWeight: "bold",
//     color: NAVY,
//     backgroundColor: HEAD,
//     borderLeftWidth: 3,
//     borderLeftColor: CYAN,
//     paddingVertical: 8,
//     paddingHorizontal: 10,
//     marginBottom: 10,
//   },

//   patientCard: {
//     borderWidth: 1,
//     borderColor: LINE,
//     borderRadius: 5,
//     padding: 12,
//     marginBottom: 17,
//   },

//   patientGrid: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//   },

//   patientField: {
//     width: "50%",
//     paddingRight: 8,
//     marginBottom: 11,
//   },

//   fullField: {
//     width: "100%",
//     paddingRight: 5,
//     marginBottom: 5,
//   },

//   fieldLabel: {
//     fontSize: 6.5,
//     color: MUTED,
//     letterSpacing: 0.5,
//     marginBottom: 4,
//   },

//   fieldValue: {
//     fontSize: 8.5,
//     fontWeight: "bold",
//     color: INK,
//   },

//   summaryContainer: {
//     flexDirection: "row",
//     marginBottom: 17,
//   },

//   summaryCard: {
//     flex: 1,
//     borderWidth: 1,
//     borderColor: LINE,
//     borderRadius: 5,
//     paddingVertical: 11,
//     paddingHorizontal: 10,
//     marginRight: 8,
//   },

//   summaryCardLast: {
//     marginRight: 0,
//   },

//   summaryLabel: {
//     fontSize: 7,
//     color: MUTED,
//     marginBottom: 6,
//   },

//   summaryValue: {
//     fontSize: 17,
//     fontWeight: "bold",
//     color: NAVY,
//   },

//   presentValue: {
//     color: "#16845B",
//   },

//   absentValue: {
//     color: "#D64A4A",
//   },

//   leaveValue: {
//     color: "#C27A00",
//   },

//   table: {
//     width: "100%",
//     borderWidth: 1,
//     borderColor: LINE,
//     borderRadius: 5,
//     overflow: "hidden",
//   },

//   tableHeader: {
//     flexDirection: "row",
//     backgroundColor: NAVY,
//     paddingVertical: 10,
//     paddingHorizontal: 11,
//   },

//   headerCell: {
//     fontSize: 7.5,
//     fontWeight: "bold",
//     color: WHITE,
//   },

//   dateColumn: {
//     width: "40%",
//   },

//   visitColumn: {
//     width: "30%",
//   },

//   statusColumn: {
//     width: "30%",
//     textAlign: "right",
//   },

//   tableRow: {
//     flexDirection: "row",
//     paddingVertical: 10,
//     paddingHorizontal: 11,
//     borderBottomWidth: 0.7,
//     borderBottomColor: LINE,
//     alignItems: "center",
//   },

//   alternateRow: {
//     backgroundColor: "#F7FAFD",
//   },

//   dateCell: {
//     width: "40%",
//     fontSize: 8,
//     color: INK,
//   },

//   visitCell: {
//     width: "30%",
//     fontSize: 8,
//     color: INK,
//   },

//   statusCell: {
//     width: "30%",
//     textAlign: "right",
//     fontSize: 8,
//     fontWeight: "bold",
//   },

//   present: {
//     color: "#16845B",
//   },

//   absent: {
//     color: "#D64A4A",
//   },

//   leave: {
//     color: "#C27A00",
//   },

//   otherStatus: {
//     color: BLUE,
//   },

//   emptyText: {
//     fontSize: 8,
//     color: MUTED,
//     textAlign: "center",
//     padding: 20,
//   },

//   tableFooter: {
//     flexDirection: "row",
//     backgroundColor: HEAD,
//     paddingVertical: 10,
//     paddingHorizontal: 11,
//     borderTopWidth: 1,
//     borderTopColor: LINE,
//   },

//   footerCell: {
//     width: "50%",
//     fontSize: 8,
//     fontWeight: "bold",
//     color: NAVY,
//   },

//   footerRight: {
//     textAlign: "right",
//   },

//   note: {
//     marginTop: 13,
//     fontSize: 7,
//     color: MUTED,
//     lineHeight: 1.5,
//   },
// });

// const formatDate = (value) => {
//   if (!value) return "—";

//   const date = new Date(value);

//   if (Number.isNaN(date.getTime())) {
//     return String(value);
//   }

//   return date.toLocaleDateString("en-IN", {
//     day: "2-digit",
//     month: "short",
//     year: "numeric",
//     timeZone: "Asia/Kolkata",
//   });
// };

// const PdfAttendanceContent = ({
//   attendance = [],
//   patient = {},
//   month = "",
// }) => {
//   const records = Array.isArray(attendance)
//     ? attendance.map((item) => ({
//         _id: item?._id,
//         id: item?.id,
//         date: item?.date,
//         status: item?.status,
//         visitType: item?.visitType,
//       }))
//     : [];

//   const totalDays = records.length;

//   const presentCount = records.filter(
//     (item) => item?.status === "Present",
//   ).length;

//   const absentCount = records.filter(
//     (item) => item?.status === "Absent",
//   ).length;

//   const leaveCount = records.filter((item) => item?.status === "Leave").length;

//   return (
//     <View style={styles.container}>
//       <Text style={styles.eyebrow}>PATIENT RECORDS / ATTENDANCE</Text>

//       <Text style={styles.title}>Attendance Report</Text>

//       <Text style={styles.subtitle}>
//         {month
//           ? `Patient attendance history for ${new Date(
//               `${month}-01T00:00:00+05:30`,
//             ).toLocaleDateString("en-IN", {
//               month: "long",
//               year: "numeric",
//               timeZone: "Asia/Kolkata",
//             })}.`
//           : "Patient attendance history and session records maintained by Movement Rehab Center LLP."}
//       </Text>

//       <Text style={styles.sectionHeading}>PATIENT INFORMATION</Text>

//       <View style={styles.patientCard}>
//         <View style={styles.patientGrid}>
//           <View style={styles.patientField}>
//             <Text style={styles.fieldLabel}>PATIENT ID</Text>
//             <Text style={styles.fieldValue}>{patient?.patientId || "—"}</Text>
//           </View>

//           <View style={styles.patientField}>
//             <Text style={styles.fieldLabel}>PATIENT NAME</Text>
//             <Text style={styles.fieldValue}>
//               {patient?.name || patient?.fullName || "—"}
//             </Text>
//           </View>

//           <View style={styles.patientField}>
//             <Text style={styles.fieldLabel}>AGE</Text>
//             <Text style={styles.fieldValue}>{patient?.age || "—"}</Text>
//           </View>

//           <View style={styles.patientField}>
//             <Text style={styles.fieldLabel}>GENDER</Text>
//             <Text style={styles.fieldValue}>{patient?.gender || "—"}</Text>
//           </View>

//           <View style={styles.patientField}>
//             <Text style={styles.fieldLabel}>CONTACT NUMBER</Text>
//             <Text style={styles.fieldValue}>
//               {patient?.contactNumber || "—"}
//             </Text>
//           </View>

//           <View style={styles.patientField}>
//             <Text style={styles.fieldLabel}>ADDRESS</Text>
//             <Text style={styles.fieldValue}>{patient?.address || "—"}</Text>
//           </View>

//           <View style={styles.fullField}>
//             <Text style={styles.fieldLabel}>CHIEF COMPLAINT</Text>
//             <Text style={styles.fieldValue}>
//               {patient?.chiefComplaint || "—"}
//             </Text>
//           </View>
//         </View>
//       </View>

//       <Text style={styles.sectionHeading}>ATTENDANCE OVERVIEW</Text>

//       <View style={styles.summaryContainer}>
//         <View style={styles.summaryCard}>
//           <Text style={styles.summaryLabel}>Total Sessions</Text>
//           <Text style={styles.summaryValue}>{totalDays}</Text>
//         </View>

//         <View style={styles.summaryCard}>
//           <Text style={styles.summaryLabel}>Present</Text>
//           <Text style={[styles.summaryValue, styles.presentValue]}>
//             {presentCount}
//           </Text>
//         </View>

//         <View style={styles.summaryCard}>
//           <Text style={styles.summaryLabel}>Absent</Text>
//           <Text style={[styles.summaryValue, styles.absentValue]}>
//             {absentCount}
//           </Text>
//         </View>

//         <View style={[styles.summaryCard, styles.summaryCardLast]}>
//           <Text style={styles.summaryLabel}>Leave</Text>
//           <Text style={[styles.summaryValue, styles.leaveValue]}>
//             {leaveCount}
//           </Text>
//         </View>
//       </View>

//       <Text style={styles.sectionHeading}>DAILY ATTENDANCE HISTORY</Text>

//       <View style={styles.table}>
//         <View style={styles.tableHeader} fixed>
//           <Text style={[styles.headerCell, styles.dateColumn]}>
//             SESSION DATE
//           </Text>

//           <Text style={[styles.headerCell, styles.visitColumn]}>
//             CLINIC / HOME CARE
//           </Text>

//           <Text style={[styles.headerCell, styles.statusColumn]}>
//             ATTENDANCE STATUS
//           </Text>
//         </View>

//         {records.length > 0 ? (
//           records.map((item, index) => {
//             const status = item?.status || "Not marked";

//             const statusStyle =
//               status === "Present"
//                 ? styles.present
//                 : status === "Absent"
//                   ? styles.absent
//                   : status === "Leave"
//                     ? styles.leave
//                     : styles.otherStatus;

//             return (
//               <View
//                 key={item?._id || item?.id || index}
//                 style={[
//                   styles.tableRow,
//                   index % 2 === 1 && styles.alternateRow,
//                 ]}
//                 wrap={false}
//               >
//                 <Text style={styles.dateCell}>{formatDate(item.date)}</Text>

//                 <Text style={styles.visitCell}>{item.visitType || "-"}</Text>

//                 <Text style={[styles.statusCell, statusStyle]}>{status}</Text>
//               </View>
//             );
//           })
//         ) : (
//           <View style={styles.tableRow}>
//             <Text style={styles.emptyText}>
//               No attendance records available.
//             </Text>
//           </View>
//         )}

//         <View style={styles.tableFooter} wrap={false}>
//           <Text style={styles.footerCell}>Total: {totalDays} Sessions</Text>

//           <Text style={[styles.footerCell, styles.footerRight]}>
//             Present: {presentCount} | Absent: {absentCount} | Leave:{" "}
//             {leaveCount}
//           </Text>
//         </View>
//       </View>

//       <Text style={styles.note}>
//         This report contains the attendance records maintained by Movement Rehab
//         Center LLP. Please contact the clinic for any corrections or
//         clarification.
//       </Text>
//     </View>
//   );
// };

// export default PdfAttendanceContent;

// import { View, Text, StyleSheet } from "@react-pdf/renderer";
// import PdfTemplate from "./PdfTemplate";

// const styles = StyleSheet.create({
//   section: {
//     marginBottom: 16,
//   },
//   title: {
//     fontSize: 14,
//     fontWeight: "bold",
//     marginBottom: 10,
//   },

//   grid: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//   },
//   col: {
//     width: "50%",
//     marginBottom: 4,
//   },
//   row: {
//     fontSize: 11,
//     marginBottom: 3,
//   },
//   label: {
//     fontWeight: "bold",
//   },
//   infoRow: {
//     marginBottom: 6,
//   },

//   table: {
//     borderWidth: 1,
//     borderColor: "#000",
//     marginTop: 10,
//   },

//   tableRow: {
//     flexDirection: "row",
//   },

//   cellHeader: {
//     flex: 1,
//     borderWidth: 1,
//     padding: 6,
//     fontWeight: "bold",
//     backgroundColor: "#eee",
//   },

//   cell: {
//     flex: 1,
//     borderWidth: 1,
//     padding: 6,
//   },
//   summaryRow: {
//     flexDirection: "row",
//     backgroundColor: "#f5f5f5",
//   },

//   summaryCell: {
//     flex: 1,
//     borderWidth: 1,
//     padding: 6,
//     fontWeight: "bold",
//   },
// });

// const PdfAttendanceContent = ({ attendance, patient }) => {
//   // console.log("att", attendance);
//   // console.log("patient", patient);
//   const totalDays = attendance?.length || 0;

//   const presentCount = attendance.filter(
//     (item) => item?.status === "Present"
//   ).length;

//   const absentCount = attendance.filter(
//     (item) => item?.status === "Absent"
//   ).length;

//   return (
//     <PdfTemplate showHeader={false}>
//       <View wrap>
//         <View style={styles.section}>
//           <Text style={styles.title}>Patient Details</Text>

//           <View style={styles.grid}>
//             <View style={styles.col}>
//               <Text style={styles.row}>
//                 <Text style={styles.label}>Patient ID:</Text>{" "}
//                 {patient.patientId}
//               </Text>
//             </View>
//             <View style={styles.col}>
//               <Text style={styles.row}>
//                 <Text style={styles.label}>Name:</Text> {patient.name}
//               </Text>
//             </View>
//             <View style={styles.col}>
//               <Text style={styles.row}>
//                 <Text style={styles.label}>Age:</Text> {patient.age}
//               </Text>
//             </View>
//             <View style={styles.col}>
//               <Text style={styles.row}>
//                 <Text style={styles.label}>Gender:</Text> {patient.gender}
//               </Text>
//             </View>
//             <View style={styles.col}>
//               <Text style={styles.row}>
//                 <Text style={styles.label}>Contact:</Text>{" "}
//                 {patient.contactNumber}
//               </Text>
//             </View>
//             <View style={styles.col}>
//               <Text style={styles.row}>
//                 <Text style={styles.label}>Address:</Text> {patient.address}
//               </Text>
//             </View>
//             <View style={{ width: "100%" }}>
//               <Text style={styles.row}>
//                 <Text style={styles.label}>Chief Complaint:</Text>{" "}
//                 {patient.chiefComplaint}
//               </Text>
//             </View>
//           </View>
//         </View>
//         <Text style={styles.title}>Attendance Report</Text>
//         <View style={styles.table}>
//           {/* Header */}
//           <View style={styles.tableRow}>
//             <Text style={styles.cellHeader}>Date</Text>
//             <Text style={styles.cellHeader}>Status</Text>
//           </View>

//           {/* Rows */}
//           {attendance.map((item, index) => (
//             <View key={index} style={styles.tableRow} wrap={false}>
//               <Text style={styles.cell}>
//                 {new Date(item?.date).toLocaleDateString("en-IN")}
//               </Text>
//               <Text style={styles.cell}>{item?.status}</Text>
//             </View>
//           ))}

//           {/* Summary Row */}
//           <View style={styles.summaryRow}>
//             <Text style={styles.summaryCell}>Total Days: {totalDays}</Text>
//             <Text style={styles.summaryCell}>
//               Present: {presentCount} | Absent: {absentCount}
//             </Text>
//           </View>
//         </View>
//       </View>
//     </PdfTemplate>
//   );
// };

// export default PdfAttendanceContent;

import { Document, Page, View, Text, StyleSheet } from "@react-pdf/renderer";

const BLUE = "#0B4BAA";
const CYAN = "#00C2CB";
const NAVY = "#092A59";
const INK = "#14302E";
const MUTED = "#5F7573";
const LINE = "#DCE6E4";
const HEAD = "#E8F0FB";
const WHITE = "#FFFFFF";

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },

  eyebrow: {
    fontSize: 7,
    fontWeight: "bold",
    color: BLUE,
    letterSpacing: 1.5,
    marginBottom: 6,
  },

  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: NAVY,
    marginBottom: 5,
  },

  subtitle: {
    fontSize: 8,
    color: MUTED,
    lineHeight: 1.5,
    marginBottom: 17,
  },

  sectionHeading: {
    fontSize: 9,
    fontWeight: "bold",
    color: NAVY,
    backgroundColor: HEAD,
    borderLeftWidth: 3,
    borderLeftColor: CYAN,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 10,
  },

  patientCard: {
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 5,
    padding: 12,
    marginBottom: 17,
  },

  patientGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },

  patientField: {
    width: "50%",
    paddingRight: 8,
    marginBottom: 11,
  },

  fullField: {
    width: "100%",
    paddingRight: 5,
    marginBottom: 5,
  },

  fieldLabel: {
    fontSize: 6.5,
    color: MUTED,
    letterSpacing: 0.5,
    marginBottom: 4,
  },

  fieldValue: {
    fontSize: 8.5,
    fontWeight: "bold",
    color: INK,
  },

  summaryContainer: {
    flexDirection: "row",
    marginBottom: 17,
  },

  summaryCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 5,
    paddingVertical: 11,
    paddingHorizontal: 10,
    marginRight: 8,
  },

  summaryCardLast: {
    marginRight: 0,
  },

  summaryLabel: {
    fontSize: 7,
    color: MUTED,
    marginBottom: 6,
  },

  summaryValue: {
    fontSize: 17,
    fontWeight: "bold",
    color: NAVY,
  },

  presentValue: {
    color: "#16845B",
  },

  absentValue: {
    color: "#D64A4A",
  },

  leaveValue: {
    color: "#C27A00",
  },

  table: {
    width: "100%",
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 5,
    overflow: "hidden",
  },

  tableHeader: {
    flexDirection: "row",
    backgroundColor: NAVY,
    paddingVertical: 10,
    paddingHorizontal: 11,
  },

  headerCell: {
    fontSize: 7.5,
    fontWeight: "bold",
    color: WHITE,
  },

  dateColumn: {
    width: "40%",
  },

  visitColumn: {
    width: "30%",
  },

  statusColumn: {
    width: "30%",
    textAlign: "right",
  },

  tableRow: {
    flexDirection: "row",
    paddingVertical: 10,
    paddingHorizontal: 11,
    borderBottomWidth: 0.7,
    borderBottomColor: LINE,
    alignItems: "center",
  },

  alternateRow: {
    backgroundColor: "#F7FAFD",
  },

  dateCell: {
    width: "40%",
    fontSize: 8,
    color: INK,
  },

  visitCell: {
    width: "30%",
    fontSize: 8,
    color: INK,
  },

  statusCell: {
    width: "30%",
    textAlign: "right",
    fontSize: 8,
    fontWeight: "bold",
  },

  present: {
    color: "#16845B",
  },

  absent: {
    color: "#D64A4A",
  },

  leave: {
    color: "#C27A00",
  },

  otherStatus: {
    color: BLUE,
  },

  emptyText: {
    fontSize: 8,
    color: MUTED,
    textAlign: "center",
    padding: 20,
  },

  tableFooter: {
    flexDirection: "row",
    backgroundColor: HEAD,
    paddingVertical: 10,
    paddingHorizontal: 11,
    borderTopWidth: 1,
    borderTopColor: LINE,
  },

  footerCell: {
    width: "50%",
    fontSize: 8,
    fontWeight: "bold",
    color: NAVY,
  },

  footerRight: {
    textAlign: "right",
  },

  note: {
    marginTop: 13,
    fontSize: 7,
    color: MUTED,
    lineHeight: 1.5,
  },
});

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
};

const PdfAttendanceContent = ({
  attendance = [],
  patient = {},
  month = "",
}) => {
  const records = Array.isArray(attendance)
    ? attendance.map((item) => ({
        _id: item?._id,
        id: item?.id,
        date: item?.date,
        status: item?.status,
        visitType: item?.visitType,
      }))
    : [];

  const totalDays = records.length;

  const presentCount = records.filter(
    (item) => item?.status === "Present",
  ).length;

  const absentCount = records.filter(
    (item) => item?.status === "Absent",
  ).length;

  const leaveCount = records.filter((item) => item?.status === "Leave").length;

  return (
    <Document>
      <Page size="A4" style={{ padding: 32 }}>
        <View style={styles.container}>
          <Text style={styles.eyebrow}>PATIENT RECORDS / ATTENDANCE</Text>

          <Text style={styles.title}>Attendance Report</Text>

          <Text style={styles.subtitle}>
            {month
              ? `Patient attendance history for ${new Date(
                  `${month}-01T00:00:00+05:30`,
                ).toLocaleDateString("en-IN", {
                  month: "long",
                  year: "numeric",
                  timeZone: "Asia/Kolkata",
                })}.`
              : "Patient attendance history and session records maintained by Movement Rehab Center LLP."}
          </Text>

          <Text style={styles.sectionHeading}>PATIENT INFORMATION</Text>

          <View style={styles.patientCard}>
            <View style={styles.patientGrid}>
              <View style={styles.patientField}>
                <Text style={styles.fieldLabel}>PATIENT ID</Text>
                <Text style={styles.fieldValue}>
                  {patient?.patientId || "—"}
                </Text>
              </View>

              <View style={styles.patientField}>
                <Text style={styles.fieldLabel}>PATIENT NAME</Text>
                <Text style={styles.fieldValue}>
                  {patient?.name || patient?.fullName || "—"}
                </Text>
              </View>

              <View style={styles.patientField}>
                <Text style={styles.fieldLabel}>AGE</Text>
                <Text style={styles.fieldValue}>{patient?.age || "—"}</Text>
              </View>

              <View style={styles.patientField}>
                <Text style={styles.fieldLabel}>GENDER</Text>
                <Text style={styles.fieldValue}>{patient?.gender || "—"}</Text>
              </View>

              <View style={styles.patientField}>
                <Text style={styles.fieldLabel}>CONTACT NUMBER</Text>
                <Text style={styles.fieldValue}>
                  {patient?.contactNumber || "—"}
                </Text>
              </View>

              <View style={styles.patientField}>
                <Text style={styles.fieldLabel}>ADDRESS</Text>
                <Text style={styles.fieldValue}>{patient?.address || "—"}</Text>
              </View>

              <View style={styles.fullField}>
                <Text style={styles.fieldLabel}>CHIEF COMPLAINT</Text>
                <Text style={styles.fieldValue}>
                  {patient?.chiefComplaint || "—"}
                </Text>
              </View>
            </View>
          </View>

          <Text style={styles.sectionHeading}>ATTENDANCE OVERVIEW</Text>

          <View style={styles.summaryContainer}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Total Sessions</Text>
              <Text style={styles.summaryValue}>{totalDays}</Text>
            </View>

            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Present</Text>
              <Text style={[styles.summaryValue, styles.presentValue]}>
                {presentCount}
              </Text>
            </View>

            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Absent</Text>
              <Text style={[styles.summaryValue, styles.absentValue]}>
                {absentCount}
              </Text>
            </View>

            <View style={[styles.summaryCard, styles.summaryCardLast]}>
              <Text style={styles.summaryLabel}>Leave</Text>
              <Text style={[styles.summaryValue, styles.leaveValue]}>
                {leaveCount}
              </Text>
            </View>
          </View>

          <Text style={styles.sectionHeading}>DAILY ATTENDANCE HISTORY</Text>

          <View style={styles.table}>
            <View style={styles.tableHeader} fixed>
              <Text style={[styles.headerCell, styles.dateColumn]}>
                SESSION DATE
              </Text>

              <Text style={[styles.headerCell, styles.visitColumn]}>
                CLINIC / HOME CARE
              </Text>

              <Text style={[styles.headerCell, styles.statusColumn]}>
                ATTENDANCE STATUS
              </Text>
            </View>

            {records.length > 0 ? (
              records.map((item, index) => {
                const status = item?.status || "Not marked";

                const statusStyle =
                  status === "Present"
                    ? styles.present
                    : status === "Absent"
                      ? styles.absent
                      : status === "Leave"
                        ? styles.leave
                        : styles.otherStatus;

                return (
                  <View
                    key={item?._id || item?.id || index}
                    style={[
                      styles.tableRow,
                      index % 2 === 1 && styles.alternateRow,
                    ]}
                    wrap={false}
                  >
                    <Text style={styles.dateCell}>{formatDate(item.date)}</Text>

                    <Text style={styles.visitCell}>
                      {item.visitType || "-"}
                    </Text>

                    <Text style={[styles.statusCell, statusStyle]}>
                      {status}
                    </Text>
                  </View>
                );
              })
            ) : (
              <View style={styles.tableRow}>
                <Text style={styles.emptyText}>
                  No attendance records available.
                </Text>
              </View>
            )}

            <View style={styles.tableFooter} wrap={false}>
              <Text style={styles.footerCell}>Total: {totalDays} Sessions</Text>

              <Text style={[styles.footerCell, styles.footerRight]}>
                Present: {presentCount} | Absent: {absentCount} | Leave:{" "}
                {leaveCount}
              </Text>
            </View>
          </View>

          <Text style={styles.note}>
            This report contains the attendance records maintained by Movement
            Rehab Center LLP. Please contact the clinic for any corrections or
            clarification.
          </Text>
        </View>
      </Page>
    </Document>
  );
};

export default PdfAttendanceContent;
