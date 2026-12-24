import districtJson from "@/data/districts.json";
import upazilaJson from "@/data/upazilas.json";

interface District {
  id: string;
  name: string;
}

interface Upazila {
  id: string;
  district_id: string;
  name: string;
}

interface DatasetEntry<T> {
  type: string;
  name?: string;
  data?: T[];
}

function extractTable<T>(
  source: unknown,
  tableName: string
): T[] {
  if (!Array.isArray(source)) {
    throw new Error(`Invalid ${tableName} dataset.`);
  }

  const table = (
    source as DatasetEntry<T>[]
  ).find(
    (entry) =>
      entry.type === "table" &&
      entry.name === tableName
  );

  if (!table || !Array.isArray(table.data)) {
    throw new Error(
      `Missing ${tableName} table.`
    );
  }

  return table.data;
}

const districts = extractTable<District>(
  districtJson,
  "districts"
);

const upazilas = extractTable<Upazila>(
  upazilaJson,
  "upazilas"
);

function sortNames(names: string[]): string[] {
  return [...new Set(names)].sort((a, b) =>
    a.localeCompare(b, "en")
  );
}

export const DISTRICT_NAMES = sortNames(
  districts.map((district) => district.name)
);

export function getUpazilaNames(
  districtName: string
): string[] {
  const district = districts.find(
    (item) =>
      item.name.toLowerCase() ===
      districtName.trim().toLowerCase()
  );

  if (!district) {
    return [];
  }

  const names = upazilas
    .filter(
      (upazila) =>
        upazila.district_id === district.id
    )
    .map((upazila) => upazila.name);

  // Compatibility with existing metropolitan-area records.
  if (district.name.toLowerCase() === "dhaka") {
    names.push("Dhanmondi");
  }

  return sortNames(names);
}

export function isValidLocation(
  district: string,
  upazila: string
): boolean {
  return getUpazilaNames(district).some(
    (name) =>
      name.toLowerCase() ===
      upazila.trim().toLowerCase()
  );
}