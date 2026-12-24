import Link from "next/link";

type DonationRequestStatus = "pending" | "inprogress" | "done" | "canceled";

export function DonationRequestDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const { id } = params;

  const mockRequests = [
    {
      id: "1",
      bloodGroup: "O+" as const,
      district: "Dhaka",
      upazila: "Savar",
      units: 3,
      status: "pending" as DonationRequestStatus,
      createdAt: new Date("2024-01-15"),
      donorSnapshot: {
        donorId: "d1",
        name: "Mohammad Ali",
        email: "mohammad@example.com",
        bloodGroup: "O+",
        district: "Dhaka",
        upazila: "Savar",
        phone: "01712345678",
      },
    },
    {
      id: "2",
      bloodGroup: "A+" as const,
      district: "Chittagong",
      upazila: "Cox's Bazar",
      units: 2,
      status: "inprogress" as DonationRequestStatus,
      createdAt: new Date("2024-01-10"),
      donorSnapshot: {
        donorId: "d2",
        name: "Fatima Begum",
        email: "fatima@example.com",
        bloodGroup: "A+",
        district: "Chittagong",
        upazila: "Cox's Bazar",
        phone: "0187654321",
      },
    },
    {
      id: "3",
      bloodGroup: "B+" as const,
      district: "Dhaka",
      upazila: "Gazipur",
      units: 1,
      status: "done" as DonationRequestStatus,
      createdAt: new Date("2023-12-20"),
      donorSnapshot: {
        donorId: "d3",
        name: "Rahim Uddin",
        email: "rahim@example.com",
        bloodGroup: "B+",
        district: "Dhaka",
        upazila: "Gazipur",
        phone: "01654321098",
      },
    },
  ];

  const request = mockRequests.find((r) => r.id === id);

  if (!request) {
    return (
      <section className="py-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-2xl font-bold crimson-600">Request Not Found</h1>
          <p className="text-slate-600">The requested donation request does not exist.</p>
          <Link href="/donation-requests" className="text-crimson-600 hover:text-crimson-500 transition-colors">
            Back to Requests
          </Link>
        </div>
      </section>
    );
  }

  // Status transition info - check explicitly against known statuses
  const isTransitionableStatus = (
    s: DonationRequestStatus
  ): s is "pending" | "inprogress" => {
    return s === "pending" || s === "inprogress";
  };

  const statusClassMap = {
    pending: "bg-crimson-100 text-crimson-600",
    inprogress: "bg-crimson-100 text-crimson-500",
    done: "bg-success-100 text-success-600",
    canceled: "bg-slate-100 text-slate-500",
  };

  return (
    <section className="py-8 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Request Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div>
            <p className="text-sm text-slate-500 uppercase tracking-wider mb-2">Blood Group</p>
            <p className="text-4xl font-bold crimson-600">{request.bloodGroup}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500 uppercase tracking-wider mb-2">Units</p>
            <p className="text-4xl font-bold">{request.units}</p>
          </div>
        </div>

        {/* Request Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div>
            <p className="text-sm text-slate-500 uppercase tracking-wider mb-2">Status</p>
            <p className={`${statusClassMap[request.status]} inline-block px-3 py-1 rounded-md mb-2`}>
              {request.status}
            </p>
          </div>
          <div>
            <p className="text-sm text-slate-500 uppercase tracking-wider mb-2">Location</p>
            <p>{request.district}, {request.upazila}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500 uppercase tracking-wider mb-2">Created</p>
            <p className="font-medium">{request.createdAt.toLocaleDateString()}</p>
          </div>
        </div>

        {/* Donor Information */}
        {request.donorSnapshot && (
          <div className="mt-8 p-6 bg-crimson-50 rounded-xl border border-border/50">
            <h3 className="text-xl font-medium crimson-600 mb-4">Donor Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-slate-500">Name</p>
                <p className="font-medium">{request.donorSnapshot.name}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Blood Group</p>
                <p className="font-medium text-crimson-600">{request.donorSnapshot.bloodGroup}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Contact</p>
                <p className="font-medium">
                  {request.donorSnapshot.phone}{" "}
                  {request.donorSnapshot.email && ` | ${request.donorSnapshot.email}`}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Status transition info */}
        {isTransitionableStatus(request.status) && (
          <div className="mt-8">
            <p className="text-sm text-slate-500">
              Current status: <span className="font-medium {statusClassMap[request.status]}">{request.status}</span>
            </p>
            <p className="text-crimson-500 mt-2">
              Contact hospital or admin to update status
            </p>
          </div>
        )}
      </div>
    </section>
  );
}