#!/usr/bin/env bash
# ArmAgri Android Battery and Power Profiling Script
# Uses Android Batterystats and Battery Historian

set -e

PACKAGE_NAME="com.armagri.app"
OUTPUT_DIR="./report/battery_profile"
mkdir -p "$OUTPUT_DIR"

echo "=== ArmAgri Android Battery Profiler ==="
echo "Ensuring connected Android device via adb..."
adb devices

echo "1. Resetting battery stats..."
adb shell dumpsys batterystats --reset
adb shell dumpsys batterystats --enable full-wake-history

echo "2. Disconnecting USB charging emulation..."
adb shell dumpsys battery unplug

echo "3. Run 50 continuous diagnostic scans on device now..."
read -p "Press ENTER after completing 50 scans on device to collect battery statistics..."

echo "4. Dumping batterystats..."
adb shell dumpsys batterystats > "$OUTPUT_DIR/batterystats.txt"
adb bugreport "$OUTPUT_DIR/bugreport.zip"

echo "5. Restoring device charging state..."
adb shell dumpsys battery reset

echo "Battery profiling complete!"
echo "Upload $OUTPUT_DIR/bugreport.zip to Google Battery Historian: https://bathist.ef.lc/ or local Docker instance."

