import divisionsJson from "./bangladesh-data/divisions.json";
import districtsJson from "./bangladesh-data/districts.json";
import upazilasJson from "./bangladesh-data/upazilas.json";

export type GeoRow = {
  id: string;
  name: string;
  bn_name: string;
  division_id?: string;
  district_id?: string;
};

const divisionsData = (divisionsJson as unknown as Array<{ type?: string; data?: GeoRow[] }>).find((item) => item.type === "table")?.data ?? [];
const districtsData = (districtsJson as unknown as Array<{ type?: string; data?: GeoRow[] }>).find((item) => item.type === "table")?.data ?? [];
const upazilasData = (upazilasJson as unknown as Array<{ type?: string; data?: GeoRow[] }>).find((item) => item.type === "table")?.data ?? [];

export const bangladeshDivisions = divisionsData;
export const bangladeshDistricts = districtsData;
export const bangladeshUpazilas = upazilasData;
