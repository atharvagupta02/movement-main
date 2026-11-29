import { View, Text, StyleSheet } from "@react-pdf/renderer";
import { assessmentFieldConfig } from "../showAssesmentDetails/assessmentFieldConfig";

const styles = StyleSheet.create({
  container: {
    fontSize: 9,
    color: "#1f2937",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#cbd5e1",
  },
  title: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#0f2557",
  },
  meta: {
    fontSize: 8,
    color: "#64748b",
  },
  section: {
    marginTop: 12,
    marginBottom: 5,
    padding: 6,
    backgroundColor: "#eaf0f8",
    borderLeftWidth: 3,
    borderLeftColor: "#2150a8",
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#0f2557",
  },
  row: {
    flexDirection: "row",
    paddingVertical: 5,
    borderBottomWidth: 0.5,
    borderBottomColor: "#e2e8f0",
  },
  label: {
    width: "38%",
    fontWeight: "bold",
    paddingRight: 8,
  },
  value: {
    width: "62%",
  },
  tableSection: {
    marginTop: 7,
    marginBottom: 8,
  },
  tableTitle: {
    fontSize: 9,
    fontWeight: "bold",
    marginBottom: 5,
    color: "#0f2557",
  },
  table: {
    width: "100%",
    borderWidth: 0.7,
    borderColor: "#94a3b8",
  },
  tableRow: {
    flexDirection: "row",
  },
  tableHeader: {
    backgroundColor: "#dbeafe",
  },
  cell: {
    flex: 1,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: "#94a3b8",
    padding: 5,
    fontSize: 8,
  },
  headerCell: {
    fontWeight: "bold",
    color: "#0f2557",
  },
  empty: {
    fontSize: 8,
    color: "#64748b",
    padding: 5,
  },
});

const formatDate = (date) => {
  if (!date) return "-";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return String(date);

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const hasValue = (value) => {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.keys(value).length > 0;
  return true;
};

const formatValue = (value) => {
  if (!hasValue(value)) return "-";

  if (Array.isArray(value)) {
    return value
      .map((item) =>
        typeof item === "object" ? formatValue(item) : String(item),
      )
      .join(", ");
  }

  if (typeof value === "object") {
    return Object.entries(value)
      .map(([key, val]) => `${key}: ${formatValue(val)}`)
      .join("\n");
  }

  return String(value);
};

const PdfAssessmentContent = ({ data = {}, assessmentType }) => {
  const fields = assessmentFieldConfig[assessmentType] || [];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {assessmentType}{" "}
          {assessmentType === "Neurological" ? "Assessment" : "Report"}
        </Text>

        <Text style={styles.meta}>
          Created On: {formatDate(data.createdAt)}
        </Text>
      </View>

      {fields.map((field, index) => {
        if (field.section) {
          return (
            <View key={`section-${index}`} style={styles.section} wrap={false}>
              <Text style={styles.sectionTitle}>{field.section}</Text>
            </View>
          );
        }

        const value = data[field.key];

        if (field.type === "table") {
          if (!Array.isArray(value) || value.length === 0) {
            return null;
          }

          return (
            <View key={field.key} style={styles.tableSection}>
              <Text style={styles.tableTitle}>{field.label}</Text>

              <View style={styles.table}>
                <View style={[styles.tableRow, styles.tableHeader]} fixed>
                  {field.columns.map((col) => (
                    <Text
                      key={col.key}
                      style={[styles.cell, styles.headerCell]}
                    >
                      {col.label}
                    </Text>
                  ))}
                </View>

                {value.map((row, rowIndex) => (
                  <View
                    key={`${field.key}-${rowIndex}`}
                    style={styles.tableRow}
                    wrap={false}
                  >
                    {field.columns.map((col) => (
                      <Text key={col.key} style={styles.cell}>
                        {col.type === "date"
                          ? formatDate(row?.[col.key])
                          : formatValue(row?.[col.key])}
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            </View>
          );
        }

        if (!hasValue(value)) return null;

        return (
          <View key={field.key} style={styles.row} wrap={false}>
            <Text style={styles.label}>{field.label}</Text>

            <Text style={styles.value}>
              {field.type === "date" ? formatDate(value) : formatValue(value)}
            </Text>
          </View>
        );
      })}
    </View>
  );
};

export default PdfAssessmentContent;
