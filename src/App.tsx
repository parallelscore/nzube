import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { EnvironmentProvider } from "@/hooks/useEnvironment";
import { AppLayout } from "@/components/AppLayout";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import Auth from "./pages/Auth";
import Landing from "./pages/Landing";
import Setup from "./pages/Setup";
import Dashboard from "./pages/Dashboard";
import Policies from "./pages/Policies";
import ChangeRequests from "./pages/ChangeRequests";
import Ledger from "./pages/Ledger";
import Simulate from "./pages/Simulate";
import Reports from "./pages/Reports";
import Integrations from "./pages/Integrations";
import Agents from "./pages/Agents";
import ApiDocs from "./pages/ApiDocs";
import AuditLog from "./pages/AuditLog";
import Environments from "./pages/Environments";
import ApprovalChains from "./pages/ApprovalChains";
import Webhooks from "./pages/Webhooks";
import GettingStarted from "./pages/GettingStarted";
import NotFound from "./pages/NotFound";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import Security from "./pages/Security";
import Product from "./pages/Product";
import UseCases from "./pages/UseCases";
import Pricing from "./pages/Pricing";
import ResetPassword from "./pages/ResetPassword";
import Settings from "./pages/Settings";
import Templates from "./pages/Templates";
import ShadowDigest from "./pages/ShadowDigest";
import Recipes from "./pages/Recipes";
import Waitlist from "./pages/Waitlist";
import Sandbox from "./pages/Sandbox";
import Skills from "./pages/Skills";
import SCLCompiler from "./pages/SCLCompiler";
import SocialGraph from "./pages/SocialGraph";
import InternalAdmin from "./pages/InternalAdmin";

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground">Loading...</div>;
  if (!session) return <Navigate to="/" replace />;
  return <AppLayout>{children}</AppLayout>;
}

function AppRoutes() {
  const { session, loading } = useAuth();

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground">Loading...</div>;

  return (
    <Routes>
      <Route path="/" element={session ? <Navigate to="/dashboard" replace /> : <Landing />} />
      <Route path="/auth" element={session ? <Navigate to="/dashboard" replace /> : <Auth />} />
      <Route path="/product" element={<Product />} />
      <Route path="/use-cases" element={<UseCases />} />
      <Route path="/sandbox" element={<Sandbox />} />
      <Route path="/setup" element={<ProtectedRoute><Setup /></ProtectedRoute>} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/policies" element={<ProtectedRoute><Policies /></ProtectedRoute>} />
      <Route path="/changes" element={<ProtectedRoute><ChangeRequests /></ProtectedRoute>} />
      <Route path="/ledger" element={<ProtectedRoute><Ledger /></ProtectedRoute>} />
      <Route path="/agents" element={<ProtectedRoute><Agents /></ProtectedRoute>} />
      <Route path="/audit" element={<ProtectedRoute><AuditLog /></ProtectedRoute>} />
      <Route path="/simulate" element={<ProtectedRoute><Simulate /></ProtectedRoute>} />
      <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
      <Route path="/integrations" element={<ProtectedRoute><Integrations /></ProtectedRoute>} />
      <Route path="/docs" element={<ProtectedRoute><ApiDocs /></ProtectedRoute>} />
      <Route path="/environments" element={<ProtectedRoute><Environments /></ProtectedRoute>} />
      <Route path="/approval-chains" element={<ProtectedRoute><ApprovalChains /></ProtectedRoute>} />
      <Route path="/webhooks" element={<ProtectedRoute><Webhooks /></ProtectedRoute>} />
      <Route path="/getting-started" element={<ProtectedRoute><GettingStarted /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
      <Route path="/templates" element={<ProtectedRoute><Templates /></ProtectedRoute>} />
        <Route path="/shadow-digest" element={<ProtectedRoute><ShadowDigest /></ProtectedRoute>} />
        <Route path="/recipes" element={<ProtectedRoute><Recipes /></ProtectedRoute>} />
        <Route path="/waitlist" element={<ProtectedRoute><Waitlist /></ProtectedRoute>} />
        <Route path="/skills" element={<ProtectedRoute><Skills /></ProtectedRoute>} />
        <Route path="/scl" element={<ProtectedRoute><SCLCompiler /></ProtectedRoute>} />
        <Route path="/social-graph" element={<ProtectedRoute><SocialGraph /></ProtectedRoute>} />
      <Route path="/internal/customers" element={<ProtectedRoute><InternalAdmin mode="customers" /></ProtectedRoute>} />
      <Route path="/internal/analytics" element={<ProtectedRoute><InternalAdmin mode="analytics" /></ProtectedRoute>} />
      <Route path="/internal/audit" element={<ProtectedRoute><InternalAdmin mode="audit" /></ProtectedRoute>} />
      <Route path="/internal/beta-controls" element={<ProtectedRoute><InternalAdmin mode="controls" /></ProtectedRoute>} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/security" element={<Security />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <EnvironmentProvider>
              <AppRoutes />
            </EnvironmentProvider>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
