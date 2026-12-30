import resolveFile from "../dataStore/resolveFile.js";
import readAll from "../dataStore/readAll.js";

export default function showAll(input) {
  const dataFilePath = resolveFile(input);
  return async c => {
    const rows = await readAll(dataFilePath);
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const today = `${yyyy}-${mm}-${dd}`;
    return c.json(rows.filter(row => row.date === today));
  };
}
