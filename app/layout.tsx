import "./globals.css";
import "react-toastify/dist/ReactToastify.css";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { AuthProvider } from "@/lib/auth-context";
import { ToastContainer } from "react-toastify";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Blood Donation Application",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning className="min-h-screen bg-background font-sans antialiased">
        <AuthProvider>
          <Navbar />
          {children}
          <Footer />
          <ToastContainer
            position="top-right"
            autoClose={4000}
            closeOnClick
            newestOnTop
            pauseOnFocusLoss
            pauseOnHover
            theme="light"
          />
        </AuthProvider>
      </body>
    </html>
  );
}