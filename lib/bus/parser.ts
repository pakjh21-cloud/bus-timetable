import { readFile } from "node:fs/promises";
import * as XLSX from "xlsx";

import type {
  BusRoute,
  ServiceDayKey,
  ServiceDaySchedule,
  TimetableColumn,
  TimetableRow,
} from "@/types/bus";

const BLOCK_ROW_COUNT = 40;
const COMPANY_ROW_OFFSET = 2;
const TRIP_HEADER_ROW_OFFSET = 4;
const STOP_HEADER_ROW_OFFSET = 5;
const SCHEDULE_ROW_OFFSET = 6;
const EFFECTIVE_DATE_ROW_OFFSET = 39;

type SheetRow = Array<string | number | boolean | null | undefined>;

function normalizeCellValue(value: SheetRow[number]) {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value).replace(/\s+/g, " ").trim();
}

function isRouteHeaderRow(rows: SheetRow[], rowIndex: number) {
  const row = rows[rowIndex] ?? [];
  const companyRow = rows[rowIndex + COMPANY_ROW_OFFSET] ?? [];
  const tripHeaderRow = rows[rowIndex + TRIP_HEADER_ROW_OFFSET] ?? [];
  const effectiveDateRow = rows[rowIndex + EFFECTIVE_DATE_ROW_OFFSET] ?? [];

  return (
    normalizeCellValue(row[0]) !== "" &&
    normalizeCellValue(row[7]) !== "" &&
    normalizeCellValue(row[11]) !== "" &&
    normalizeCellValue(row[19]) !== "" &&
    normalizeCellValue(companyRow[0]) === "운행사" &&
    normalizeCellValue(tripHeaderRow[0]) === "구분" &&
    normalizeCellValue(effectiveDateRow[0]) === "시행일"
  );
}

function normalizeTimeString(value: string) {
  const matched = value.match(/(\d{1,2}:\d{2})/);
  if (!matched) {
    return "";
  }

  const [hours, minutes] = matched[1].split(":").map(Number);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function excelTimeToString(value: SheetRow[number]) {
  if (typeof value === "number") {
    return XLSX.SSF.format("hh:mm", value);
  }

  return normalizeTimeString(normalizeCellValue(value));
}

function excelDurationToText(value: SheetRow[number]) {
  if (typeof value === "number") {
    const totalMinutes = Math.round(value * 24 * 60);
    return `${totalMinutes}분`;
  }

  return normalizeCellValue(value);
}

function extractScheduleColumns(rows: SheetRow[], rowIndex: number) {
  const tripRow = rows[rowIndex + TRIP_HEADER_ROW_OFFSET] ?? [];
  const stopRow = rows[rowIndex + STOP_HEADER_ROW_OFFSET] ?? [];
  const columns: Array<TimetableColumn & { columnIndex: number }> = [];

  for (let columnIndex = 1; columnIndex <= 20; columnIndex += 1) {
    const label = normalizeCellValue(stopRow[columnIndex]);
    if (!label) {
      continue;
    }

    columns.push({
      key: `column-${columnIndex}`,
      label,
      tripNumber: normalizeCellValue(tripRow[columnIndex]),
      columnIndex,
    });
  }

  return columns;
}

function extractScheduleRows(rows: SheetRow[], rowIndex: number, columnIndexes: number[]) {
  const scheduleRows: TimetableRow[] = [];

  for (
    let currentRowIndex = rowIndex + SCHEDULE_ROW_OFFSET;
    currentRowIndex < rowIndex + EFFECTIVE_DATE_ROW_OFFSET;
    currentRowIndex += 1
  ) {
    const currentRow = rows[currentRowIndex] ?? [];
    const index = normalizeCellValue(currentRow[0]);
    const values = columnIndexes.map((columnIndex) => excelTimeToString(currentRow[columnIndex]));

    if (!values.some(Boolean)) {
      continue;
    }

    scheduleRows.push({
      index,
      values,
    });
  }

  return scheduleRows;
}

function timeToMinutes(time: string) {
  const matched = time.match(/^(\d{2}):(\d{2})$/);
  if (!matched) {
    return null;
  }

  return Number(matched[1]) * 60 + Number(matched[2]);
}

function deriveBoundaryTimes(scheduleRows: TimetableRow[]) {
  const flattenedTimes = scheduleRows
    .flatMap((row) => row.values)
    .map((value) => ({ value, minutes: timeToMinutes(value) }))
    .filter((item): item is { value: string; minutes: number } => item.minutes !== null)
    .sort((left, right) => left.minutes - right.minutes);

  return {
    firstBus: flattenedTimes[0]?.value ?? "",
    lastBus: flattenedTimes.at(-1)?.value ?? "",
  };
}

function mapDayLabelToKeys(dayLabel: string): ServiceDayKey[] {
  const normalized = dayLabel.replace(/\s+/g, "");

  if (normalized === "평일") {
    return ["weekday"];
  }

  if (normalized === "토요일") {
    return ["saturday"];
  }

  if (normalized === "휴일") {
    return ["holiday"];
  }

  if (normalized === "휴,토") {
    return ["holiday", "saturday"];
  }

  return [];
}

function dayKeyToLabel(dayKey: ServiceDayKey) {
  switch (dayKey) {
    case "weekday":
      return "평일";
    case "saturday":
      return "토요일";
    case "holiday":
      return "휴일";
    default:
      return dayKey;
  }
}

function buildRouteKey(routeNumber: string) {
  return routeNumber.replace(/\s+/g, "").replace(/\r?\n/g, "");
}

export async function parseBusWorkbook(filePath: string, sourceFileUrl: string, updatedAt: string) {
  const fileBuffer = await readFile(filePath);
  const workbook = XLSX.read(fileBuffer, { type: "buffer" });
  const worksheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<SheetRow>(worksheet, {
    header: 1,
    defval: "",
  });

  const routes = new Map<string, BusRoute>();

  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    if (!isRouteHeaderRow(rows, rowIndex)) {
      continue;
    }

    const headerRow = rows[rowIndex] ?? [];
    const metaRow = rows[rowIndex + COMPANY_ROW_OFFSET] ?? [];
    const effectiveDateRow = rows[rowIndex + EFFECTIVE_DATE_ROW_OFFSET] ?? [];
    const routeNumber = normalizeCellValue(headerRow[0]);
    const routeKey = buildRouteKey(routeNumber);
    const dayKeys = mapDayLabelToKeys(normalizeCellValue(headerRow[19]));
    const columns = extractScheduleColumns(rows, rowIndex);
    const scheduleRows = extractScheduleRows(
      rows,
      rowIndex,
      columns.map((column) => column.columnIndex),
    );
    const { firstBus, lastBus } = deriveBoundaryTimes(scheduleRows);

    const schedule: Omit<ServiceDaySchedule, "key"> = {
      label: normalizeCellValue(headerRow[19]),
      firstBus,
      lastBus,
      averageInterval: excelDurationToText(headerRow[25]),
      effectiveDate: normalizeCellValue(effectiveDateRow[2]),
      table: {
        columns: columns.map((column) => ({
          key: column.key,
          label: column.label,
          tripNumber: column.tripNumber,
        })),
        rows: scheduleRows,
      },
    };

    const existingRoute =
      routes.get(routeKey) ??
      ({
        routeNumber,
        routeKey,
        startPoint: normalizeCellValue(headerRow[7]),
        endPoint: normalizeCellValue(headerRow[11]),
        firstBus,
        lastBus,
        interval: excelDurationToText(headerRow[25]),
        duration: excelDurationToText(metaRow[19]),
        company: normalizeCellValue(metaRow[2]),
        sourceFileUrl,
        updatedAt,
        availableServiceDays: [],
        timetableImage: {
          weekday: sourceFileUrl,
          saturday: sourceFileUrl,
          holiday: sourceFileUrl,
        },
        schedules: {},
      } satisfies BusRoute);

    for (const dayKey of dayKeys) {
      existingRoute.schedules[dayKey] = {
        ...schedule,
        key: dayKey,
        label: dayKeyToLabel(dayKey),
      };

      if (!existingRoute.availableServiceDays.includes(dayKey)) {
        existingRoute.availableServiceDays.push(dayKey);
      }
    }

    const preferredSchedule =
      existingRoute.schedules.weekday ??
      existingRoute.schedules.saturday ??
      existingRoute.schedules.holiday;

    existingRoute.firstBus = preferredSchedule?.firstBus ?? existingRoute.firstBus;
    existingRoute.lastBus = preferredSchedule?.lastBus ?? existingRoute.lastBus;
    existingRoute.interval = preferredSchedule?.averageInterval ?? existingRoute.interval;

    routes.set(routeKey, existingRoute);
    rowIndex += BLOCK_ROW_COUNT - 1;
  }

  return Array.from(routes.values()).sort((left, right) =>
    left.routeNumber.localeCompare(right.routeNumber, "ko"),
  );
}
