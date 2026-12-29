import { api, type ApiMeta } from "@/lib/api";

export type FundingStatus =
  | "pledged"
  | "paid"
  | "refunded"
  | "partially_refunded"
  | "failed";

export interface FundingRecord {
  id: string;
  requestId: string;
  payerId: string;
  amount: number;
  currency: string;
  status: FundingStatus;
  createdAt: string;
  payer?: { name: string | null; email: string | null } | null;
  request?: {
    bloodGroup: string;
    district: string;
    upazila: string;
    units: number;
    status: string;
  } | null;
  recipient?: {
    name: string | null;
    email: string | null;
    phone: string | null;
  } | null;
  hospital?: {
    name: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
  } | null;
  payment?: {
    status: "pending" | "paid" | "failed" | "refunded" | "partially_refunded";
    verifiedAt: string | null;
  } | null;
}

export interface FundableDonationRequest {
  id: string;
  bloodGroup: string;
  district: string;
  upazila: string;
  units: number;
  status: "pending" | "inprogress";
}

export interface FundingPledge {
  id: string;
  requestId: string;
  payerId: string;
  amount: number;
  currency: string;
  status: FundingStatus;
  createdAt: string;
}

export async function getFundingHistory(params: {
  page: number;
  limit: number;
  status?: FundingStatus;
}) {
  const response = await api.getProtected<FundingRecord[]>("/funding", {
    ...params,
    sortBy: "createdAt",
    sortOrder: "desc",
  });
  if (!response.data || !response.meta) {
    throw new Error("The funding history response was incomplete.");
  }
  return { records: response.data, meta: response.meta };
}

export async function getFundableDonationRequests() {
  const response = await api.get<FundableDonationRequest[]>("/donation-requests/fundable", {
    page: 1,
    limit: 50,
    sortOrder: "desc",
  });
  if (!response.data || !response.meta) {
    throw new Error("The donation request response was incomplete.");
  }
  return response.data;
}

export async function createFundingPledge(input: {
  requestId: string;
  amount: number;
  currency: "BDT";
}) {
  const response = await api.postProtected<FundingPledge>("/funding", input);
  if (!response.data) {
    throw new Error("The funding pledge response was incomplete.");
  }
  return response.data;
}
