export type DonationStatus = "pending" | "inprogress" | "done" | "canceled";
export type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";

export interface DonationRequestFields {
  recipientName: string;
  contactNumber: string;
  division: string;
  district: string;
  upazila: string;
  hospitalName: string;
  address: string;
  bloodGroup: BloodGroup | "";
  units: number;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
}

export interface DonationRequest extends DonationRequestFields {
  id: string;
  status: DonationStatus;
  createdAt: string;
  donorSnapshot?: {
    name?: string;
    email?: string;
  } | null;
}

export const EMPTY_REQUEST_FIELDS: DonationRequestFields = {
  recipientName: "",
  contactNumber: "",
  division: "",
  district: "",
  upazila: "",
  hospitalName: "",
  address: "",
  bloodGroup: "",
  units: 1,
  donationDate: "",
  donationTime: "",
  requestMessage: "",
};

export function getRequestFields(request: Partial<DonationRequest>): DonationRequestFields {
  return {
    recipientName: request.recipientName ?? "",
    contactNumber: request.contactNumber ?? "",
    division: request.division ?? "",
    district: request.district ?? "",
    upazila: request.upazila ?? "",
    hospitalName: request.hospitalName ?? "",
    address: request.address ?? "",
    bloodGroup: request.bloodGroup ?? "",
    units: request.units ?? 1,
    donationDate: request.donationDate ?? "",
    donationTime: request.donationTime ?? "",
    requestMessage: request.requestMessage ?? "",
  };
}

export function formatDonationStatus(status: DonationStatus) {
  return status === "inprogress"
    ? "In Progress"
    : status.charAt(0).toUpperCase() + status.slice(1);
}
