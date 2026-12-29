import { Chatbot } from "@/app/chatbot";

export default function ChatbotPage() {
  return (
    <main className="flex min-h-[calc(100svh-68px)] flex-col bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-crimson-50/70 via-warm-50 to-white px-3 py-5 sm:px-6 sm:py-8">
      <Chatbot />
    </main>
  );
}
