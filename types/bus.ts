export type ServiceDayKey = "weekday" | "saturday" | "holiday";

export type ChatIntent =
  | "timetable"
  | "firstBus"
  | "lastBus"
  | "interval"
  | "duration"
  | "routeInfo"
  | "summary";

export interface TimetableColumn {
  key: string;
  label: string;
  tripNumber: string;
}

export interface TimetableRow {
  index: string;
  values: string[];
}

export interface TimetableTable {
  columns: TimetableColumn[];
  rows: TimetableRow[];
}

export interface ServiceDaySchedule {
  key: ServiceDayKey;
  label: string;
  firstBus: string;
  lastBus: string;
  averageInterval: string;
  effectiveDate: string;
  table: TimetableTable;
}

export interface TimetableImageSet {
  weekday: string;
  saturday: string;
  holiday: string;
}

export interface BusRoute {
  routeNumber: string;
  routeKey: string;
  startPoint: string;
  endPoint: string;
  firstBus: string;
  lastBus: string;
  interval: string;
  duration: string;
  company: string;
  sourceFileUrl: string;
  updatedAt: string;
  availableServiceDays: ServiceDayKey[];
  timetableImage: TimetableImageSet;
  schedules: Partial<Record<ServiceDayKey, ServiceDaySchedule>>;
}

export interface BusRouteSummary {
  routeNumber: string;
  startPoint: string;
  endPoint: string;
  firstBus: string;
  lastBus: string;
  interval: string;
  availableServiceDays: ServiceDayKey[];
}

export interface ParsedChatIntent {
  routeQuery: string | null;
  intent: ChatIntent;
  serviceDay: ServiceDayKey | null;
}
