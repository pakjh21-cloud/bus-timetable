import { stat } from "node:fs/promises";
import path from "node:path";

const BUS_TIMETABLE_FILE_NAME = "bus_timetable.xls";

export async function getBusTimetableSource() {
  const absolutePath = path.join(process.cwd(), "public", BUS_TIMETABLE_FILE_NAME);
  const fileStat = await stat(absolutePath);

  return {
    absolutePath,
    fileName: BUS_TIMETABLE_FILE_NAME,
    publicUrl: `/${BUS_TIMETABLE_FILE_NAME}`,
    updatedAt: fileStat.mtime.toISOString(),
    size: fileStat.size,
    mtimeMs: fileStat.mtimeMs,
  };
}
