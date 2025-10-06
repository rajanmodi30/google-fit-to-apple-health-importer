import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ScrollView,
  Alert,
  Switch,
} from "react-native";
import { useState } from "react";
import {
  useHealthkitAuthorization,
  saveQuantitySample,
} from "@kingstinct/react-native-healthkit";
import * as DocumentPicker from "expo-document-picker";

// CSV Parser
function parseCSV(csvText: string) {
  const lines = csvText.split("\n");
  const headers = lines[0].split(",");

  const data = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;

    const values = lines[i].split(",");
    const row: any = {};

    headers.forEach((header, index) => {
      row[header.trim()] = values[index]?.trim() || "";
    });

    data.push(row);
  }

  return data;
}

export default function HomeScreen() {
  const readTypes = [
    "HKQuantityTypeIdentifierBloodGlucose",
    "HKQuantityTypeIdentifierBodyMass",
    "HKQuantityTypeIdentifierStepCount",
    "HKQuantityTypeIdentifierDistanceWalkingRunning",
    "HKQuantityTypeIdentifierActiveEnergyBurned",
    "HKQuantityTypeIdentifierHeartRate",
  ] as const;

  const writeTypes = [
    "HKQuantityTypeIdentifierBodyMass",
    "HKQuantityTypeIdentifierStepCount",
    "HKQuantityTypeIdentifierDistanceWalkingRunning",
    "HKQuantityTypeIdentifierActiveEnergyBurned",
    "HKQuantityTypeIdentifierHeartRate",
  ] as const;

  const [authorizationStatus, requestAuthorization] = useHealthkitAuthorization(
    readTypes,
    writeTypes,
  );

  const [importProgress, setImportProgress] = useState<string>("");
  const [testMode, setTestMode] = useState<boolean>(true);

  const handleImport = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          "text/csv",
          "text/comma-separated-values",
          "application/csv",
          "application/vnd.ms-excel",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        ],
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        setImportProgress("File selection cancelled");
        return;
      }

      const file = result.assets[0];
      setImportProgress(`Selected: ${file.name}`);

      // Read and parse CSV
      const response = await fetch(file.uri);
      const csvText = await response.text();

      setImportProgress(`Parsing CSV...`);

      const parsedData = parseCSV(csvText);
      setImportProgress(`Parsed ${parsedData.length} rows. Starting import...`);

      // Import records (test mode = first 10, full = all)
      let imported = 0;
      let skipped = 0;
      let errors = 0;
      const maxRows = testMode
        ? Math.min(10, parsedData.length)
        : parsedData.length;

      for (let i = 0; i < maxRows; i++) {
        const row = parsedData[i];

        try {
          const dateStr = row["Date"];
          if (!dateStr) {
            skipped++;
            continue;
          }

          const [year, month, day] = dateStr.split("-");
          const date = new Date(
            parseInt(year),
            parseInt(month) - 1,
            parseInt(day),
            12,
            0,
            0,
          );

          let recordsImported = 0;

          // Import Weight
          const weight = parseFloat(row["Average weight (kg)"]);
          if (!isNaN(weight) && weight > 0) {
            await saveQuantitySample(
              "HKQuantityTypeIdentifierBodyMass",
              "kg",
              weight,
              date,
              date,
              {},
            );
            recordsImported++;
          }

          // Import Steps
          const steps = parseFloat(row["Step count"]);
          if (!isNaN(steps) && steps > 0) {
            await saveQuantitySample(
              "HKQuantityTypeIdentifierStepCount",
              "count",
              steps,
              date,
              date,
              {},
            );
            recordsImported++;
          }

          // Import Distance
          const distance = parseFloat(row["Distance (m)"]);
          if (!isNaN(distance) && distance > 0) {
            await saveQuantitySample(
              "HKQuantityTypeIdentifierDistanceWalkingRunning",
              "m",
              distance,
              date,
              date,
              {},
            );
            recordsImported++;
          }

          // Import Calories
          const calories = parseFloat(row["Calories (kcal)"]);
          if (!isNaN(calories) && calories > 0) {
            await saveQuantitySample(
              "HKQuantityTypeIdentifierActiveEnergyBurned",
              "kcal",
              calories,
              date,
              date,
              {},
            );
            recordsImported++;
          }

          if (recordsImported > 0) {
            imported++;
          } else {
            skipped++;
          }

          // Update progress every 10 rows
          if (i % 10 === 0) {
            setImportProgress(
              `Importing... ${i}/${maxRows} days (${imported} imported, ${skipped} skipped)`,
            );
          }
        } catch (error) {
          console.error(`Error importing row ${i}:`, error);
          errors++;
        }
      }

      const modeText = testMode ? " (TEST MODE)" : "";
      setImportProgress(
        `✅ Import complete${modeText}! ${imported} days imported, ${skipped} skipped, ${errors} errors`,
      );
      Alert.alert(
        `Import Complete${modeText}`,
        `Successfully imported ${imported} days\n${skipped} days skipped\n${errors} errors`,
      );
    } catch (error) {
      setImportProgress(`Error: ${error}`);
      Alert.alert("Error", `Failed to load CSV: ${error}`);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Google Fit → Apple Health</Text>
          <Text style={styles.subtitle}>Import your fitness data</Text>
        </View>

        <View style={styles.statusCard}>
          <Text style={styles.statusLabel}>Authorization Status</Text>
          <Text style={styles.statusValue}>
            {authorizationStatus === 2
              ? "✅ Authorized"
              : authorizationStatus === 1
                ? "⏳ Not Determined"
                : "❌ Not Authorized"}
          </Text>
        </View>

        {authorizationStatus !== 2 && (
          <TouchableOpacity
            style={styles.button}
            onPress={requestAuthorization}
          >
            <Text style={styles.buttonText}>Request HealthKit Permission</Text>
          </TouchableOpacity>
        )}

        {authorizationStatus === 2 && (
          <>
            <View style={styles.modeCard}>
              <View style={styles.modeRow}>
                <View>
                  <Text style={styles.modeTitle}>
                    {testMode ? "🧪 Test Mode" : "📊 Full Import"}
                  </Text>
                  <Text style={styles.modeSubtitle}>
                    {testMode
                      ? "Import first 10 records"
                      : "Import all records"}
                  </Text>
                </View>
                <Switch
                  value={!testMode}
                  onValueChange={(value) => setTestMode(!value)}
                  trackColor={{ false: "#767577", true: "#34C759" }}
                  thumbColor="#fff"
                />
              </View>
            </View>

            <TouchableOpacity
              style={styles.buttonPrimary}
              onPress={handleImport}
            >
              <Text style={styles.buttonText}>
                📁{" "}
                {testMode ? "Test Import (10 records)" : "Import All Records"}
              </Text>
            </TouchableOpacity>

            {importProgress !== "" && (
              <View style={styles.progressCard}>
                <Text style={styles.progressText}>{importProgress}</Text>
              </View>
            )}
          </>
        )}

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>What will be imported:</Text>
          <Text style={styles.infoText}>• Weight (kg)</Text>
          <Text style={styles.infoText}>• Step count</Text>
          <Text style={styles.infoText}>• Distance (meters)</Text>
          <Text style={styles.infoText}>• Calories (kcal)</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  scrollContent: {
    padding: 20,
    paddingTop: 60,
  },
  header: {
    marginBottom: 30,
    alignItems: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#1a1a1a",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
  },
  statusCard: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusLabel: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
  },
  statusValue: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  button: {
    backgroundColor: "#007AFF",
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 16,
  },
  buttonPrimary: {
    backgroundColor: "#34C759",
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 16,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  progressCard: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  progressText: {
    fontSize: 14,
    color: "#1a1a1a",
  },
  infoCard: {
    backgroundColor: "#e3f2fd",
    padding: 20,
    borderRadius: 12,
    marginTop: 20,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: "#333",
    marginBottom: 8,
  },
  modeCard: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  modeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  modeTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 4,
  },
  modeSubtitle: {
    fontSize: 14,
    color: "#666",
  },
});
