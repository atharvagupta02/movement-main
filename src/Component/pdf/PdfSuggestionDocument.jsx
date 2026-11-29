
// import React from "react";
// import {
//   Text,
//   View,
//   StyleSheet,
// } from "@react-pdf/renderer";

// import PdfTemplate, { pdfStyles } from "./PdfTemplate";

// const styles = StyleSheet.create({
//   pageContent: {
//     paddingHorizontal: 5,
//     paddingTop: 2,
//     paddingBottom: 5,
//   },

//   title: {
//     fontSize: 18,
//     fontWeight: "bold",
//     color: "#092A59",
//     textAlign: "center",
//     letterSpacing: 0.8,
//     marginBottom: 8,
//   },

//   dateText: {
//     fontSize: 8,
//     color: "#5F7573",
//     textAlign: "right",
//     marginBottom: 12,
//   },

//   section: {
//     marginBottom: 12,
//   },

//   sectionTitle: {
//     fontSize: 10,
//     fontWeight: "bold",
//     color: "#092A59",
//     backgroundColor: "#E8F0FB",
//     borderLeftWidth: 3,
//     borderLeftColor: "#00C2CB",
//     paddingVertical: 8,
//     paddingHorizontal: 10,
//     marginBottom: 9,
//   },

//   grid: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//   },

//   col: {
//     width: "50%",
//     marginBottom: 8,
//     paddingRight: 8,
//   },

//   fullCol: {
//     width: "100%",
//     marginBottom: 5,
//   },

//   row: {
//     fontSize: 9,
//     color: "#14302E",
//     lineHeight: 1.5,
//   },

//   label: {
//     fontWeight: "bold",
//     color: "#0B4BAA",
//   },

//   divider: {
//     borderBottomWidth: 1,
//     borderBottomColor: "#DCE6E4",
//     marginVertical: 9,
//   },

//   suggestionBox: {
//     borderWidth: 1,
//     borderColor: "#DCE6E4",
//     padding: 13,
//     minHeight: 145,
//   },

//   suggestionText: {
//     fontSize: 9,
//     color: "#14302E",
//     lineHeight: 1.8,
//   },

//   signatureSection: {
//     marginTop: 35,
//     alignItems: "flex-end",
//   },

//   signatureLine: {
//     width: 140,
//     borderTopWidth: 1,
//     borderTopColor: "#0B4BAA",
//     paddingTop: 6,
//     textAlign: "center",
//     fontSize: 8,
//     color: "#092A59",
//   },
// });

// const formatDate = (date) => {
//   if (!date) return "N/A";

//   const parsedDate = new Date(date);

//   if (Number.isNaN(parsedDate.getTime())) return "N/A";

//   return parsedDate.toLocaleDateString("en-IN", {
//     day: "2-digit",
//     month: "short",
//     year: "numeric",
//     timeZone: "Asia/Kolkata",
//   });
// };

// const SuggestionPdf = ({
//   patient = {},
//   suggestionText = "",
//   date = new Date(),
// }) => {
//   return (
//     <PdfTemplate
//       showHeader={true}
//       showSignature={false}
//       showFooter={true}
//     >
//       <View style={styles.pageContent}>

//         {/* DOCUMENT TITLE */}
//         <Text style={styles.title}>
//           DOCTOR'S SUGGESTION
//         </Text>

//         <Text style={styles.dateText}>
//           Date: {formatDate(date)}
//         </Text>

//         {/* PATIENT DETAILS */}
//         <View style={styles.section}>
//           <Text style={styles.sectionTitle}>
//             PATIENT DETAILS
//           </Text>

//           <View style={styles.grid}>

//             <View style={styles.col}>
//               <Text style={styles.row}>
//                 <Text style={styles.label}>Patient ID: </Text>
//                 {patient?.patientId || "N/A"}
//               </Text>
//             </View>

//             <View style={styles.col}>
//               <Text style={styles.row}>
//                 <Text style={styles.label}>Name: </Text>
//                 {patient?.name || patient?.patientName || "N/A"}
//               </Text>
//             </View>

//             <View style={styles.col}>
//               <Text style={styles.row}>
//                 <Text style={styles.label}>Age: </Text>
//                 {patient?.age ?? "N/A"}
//               </Text>
//             </View>

//             <View style={styles.col}>
//               <Text style={styles.row}>
//                 <Text style={styles.label}>Gender: </Text>
//                 {patient?.gender || "N/A"}
//               </Text>
//             </View>

//             <View style={styles.col}>
//               <Text style={styles.row}>
//                 <Text style={styles.label}>Contact: </Text>
//                 {patient?.contactNumber || "N/A"}
//               </Text>
//             </View>

//             <View style={styles.col}>
//               <Text style={styles.row}>
//                 <Text style={styles.label}>Address: </Text>
//                 {patient?.address || "N/A"}
//               </Text>
//             </View>

//             <View style={styles.fullCol}>
//               <Text style={styles.row}>
//                 <Text style={styles.label}>
//                   Chief Complaint:{" "}
//                 </Text>
//                 {patient?.chiefComplaint || "N/A"}
//               </Text>
//             </View>

//           </View>
//         </View>

//         <View style={styles.divider} />

//         {/* SUGGESTIONS */}
//         <View style={styles.section}>
//           <Text style={styles.sectionTitle}>
//             RECOMMENDED TESTS / INVESTIGATIONS / SUGGESTIONS
//           </Text>

//           <View style={styles.suggestionBox}>
//             <Text style={styles.suggestionText}>
//               {suggestionText?.trim() || "N/A"}
//             </Text>
//           </View>
//         </View>

//         {/* DOCTOR SIGNATURE */}
//         <View style={styles.signatureSection}>
//           <Text style={styles.signatureLine}>
//             Doctor's Signature
//           </Text>
//         </View>

//       </View>
//     </PdfTemplate>
//   );
// };

// export default SuggestionPdf;



import React from "react";
import {
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";

import PdfTemplate from "./PdfTemplate";

const styles = StyleSheet.create({
  content: {
    width: "100%",
    paddingTop: 5,
  },

  title: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#092A59",
    textAlign: "center",
    marginBottom: 8,
  },

  date: {
    fontSize: 8,
    color: "#5F7573",
    textAlign: "right",
    marginBottom: 18,
  },

  section: {
    marginBottom: 16,
  },

  heading: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#092A59",
    marginBottom: 10,
  },

  patientGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },

  patientItem: {
    width: "50%",
    marginBottom: 10,
    paddingRight: 10,
  },

  fullWidth: {
    width: "100%",
    marginBottom: 10,
  },

  label: {
    fontSize: 8,
    fontWeight: "bold",
    color: "#0B4BAA",
  },

  value: {
    fontSize: 9,
    color: "#14302E",
    lineHeight: 1.5,
  },

  suggestionText: {
    fontSize: 9,
    color: "#14302E",
    lineHeight: 1.8,
  },

  signature: {
    marginTop: 40,
    alignItems: "flex-end",
  },

  signatureText: {
    fontSize: 8,
    color: "#092A59",
  },
});

const formatDate = (date) => {
  if (!date) return "N/A";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "N/A";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
};

const SuggestionPdf = ({
  patient = {},
  suggestionText = "",
  date = new Date(),
}) => {
  const details = [
    ["Patient ID", patient?.patientId],
    ["Name", patient?.name || patient?.patientName],
    ["Age", patient?.age],
    ["Gender", patient?.gender],
    ["Contact", patient?.contactNumber],
    ["Address", patient?.address],
  ];

  return (
    <PdfTemplate
>
    </PdfTemplate>
  );
};

export default SuggestionPdf;
