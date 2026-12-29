import { Chatbot } from "@/app/chatbot";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";

export default function DashboardChatbotPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout title="AI Blood Donation Assistant">
        <Chatbot />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
