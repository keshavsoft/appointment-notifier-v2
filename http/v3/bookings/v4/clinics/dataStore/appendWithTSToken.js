import readAll from "./readAll.js";
import writeAll from "./writeAll.js";

/** Assigns an id if missing, appends the row, persists, and returns it. */
export default async function append(dataFilePath, row) {
  const rows = await readAll(dataFilePath);
  if (row.id == null) row.id = Date.now();
  if (row.createdAt == null) row.createdAt = new Date().toISOString();
  if (row.tokenNumber == null) {
    const maxToken = rows.reduce((max, r) => {
      const n = Number(r?.tokenNumber);
      return Number.isFinite(n) && n > max ? n : max;
    }, 0);
    row.tokenNumber = maxToken + 1;
  }
  rows.push(row);
  await writeAll(dataFilePath, rows);
  return row;
};