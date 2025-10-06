# Google Fit to Apple Health Importer

Import your Google Fit activity data into Apple Health.

## Features

- ✅ Import Weight (kg)
- ✅ Import Step Count
- ✅ Import Distance (meters)
- ✅ Import Active Calories (kcal)
- ✅ Test mode - import first 10 records
- ✅ Full import - import all records
- ✅ Progress tracking during import

## How to Use

### 1. Export Data from Google Fit

1. Go to [Google Takeout](https://takeout.google.com/)
2. Deselect all products
3. Select **Fit** only
4. Click "Next step"
5. Choose export format and delivery method
6. Download your data
7. Extract the ZIP file
8. Locate the file: `Takeout/Fit/Daily activity metrics.csv`

### 2. Prepare Your CSV

Your CSV file should have these columns:

```csv
Date,Calories (kcal),Distance (m),Step count,Average weight (kg)
2024-01-01,2750.5,5430.2,7245,75.5
2024-01-02,3200.8,8920.5,11234,75.3
```

**Required Columns:**
- `Date` - Format: YYYY-MM-DD
- `Calories (kcal)` - Active calories burned
- `Distance (m)` - Distance in meters
- `Step count` - Number of steps
- `Average weight (kg)` - Body weight in kilograms

**Note:** You can have additional columns (they will be ignored). Missing values are OK - the app will skip them.

### 3. Import to Apple Health

1. Open the app on your iOS device
2. Tap **Request HealthKit Permission**
3. Grant all requested permissions
4. Choose import mode:
   - **Test Mode** - Import first 10 records to verify
   - **Full Import** - Import all records
5. Tap **Select CSV File**
6. Choose your exported CSV file
7. Wait for import to complete
8. Check Apple Health app to verify your data

## Example Data

See `example-data.csv` for a sample file format with 10 days of data.

## Troubleshooting

### App crashes on launch
- Make sure you have the latest iOS version
- Try reinstalling the app

### "Not authorized" error
- Go to Settings → Privacy & Security → Health
- Make sure the app has write permissions for all data types

### No data appears in Health app
- Open Apple Health app
- Go to Browse → Activity
- Check specific metrics (Steps, Distance, etc.)
- Make sure dates match your CSV data

### Import shows "0 days imported"
- Check CSV format matches the example
- Verify Date column format is YYYY-MM-DD
- Ensure numeric values don't have special characters

## Technical Details

**Supported Data Types:**
- `HKQuantityTypeIdentifierBodyMass` - Weight
- `HKQuantityTypeIdentifierStepCount` - Steps
- `HKQuantityTypeIdentifierDistanceWalkingRunning` - Distance
- `HKQuantityTypeIdentifierActiveEnergyBurned` - Calories

**Data Format:**
- Weight: kilograms (kg)
- Steps: count
- Distance: meters (m)
- Calories: kilocalories (kcal)

**Import Time:**
All records are timestamped at 12:00 PM on their respective dates.

## Privacy

All data is processed locally on your device. Nothing is sent to external servers.

## License

MIT
