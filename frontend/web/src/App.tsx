import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/stores/authStore';
import { LandingPage } from '@/pages/public/LandingPage';
import {
  AboutPage,
  CommunityShowcasePage,
  FeaturesPage,
  InstitutionsPage,
  ResourcesPage,
} from '@/pages/public/PublicInfoPages';
import { LoginPage, OnboardingPage, RegisterPage } from '@/pages/public/AuthPages';
import { DashboardHomePage } from '@/pages/dashboard/DashboardHomePage';
import {
  CommutePodsPage,
  CommunityPage,
  EventsPage,
  MessagesPage,
} from '@/pages/dashboard/CommunityModulesPages';
import {
  ContributionsPage,
  ReferralsPage,
  TrustPage,
} from '@/pages/dashboard/TrustAndImpactPages';
import {
  DeviceContinuityPage,
  EmergencyPage,
  ExploreMapPage,
  JourneysPage,
  SafetyCirclesPage,
} from '@/pages/dashboard/MobilityAndSafetyPages';
import {
  HelpPage,
  ReportsPage,
  SettingsPage,
  VaultPage,
  VoiceAiPage,
} from '@/pages/dashboard/AiCivicAndPrivacyPages';
import {
  InstitutionAnalyticsPage,
  InstitutionCasesPage,
  InstitutionDashboardPage,
  InstitutionImpactPage,
  InstitutionMapPage,
} from '@/pages/institution/InstitutionPages';
import {
  DemoSandboxPage,
  EvaluationPortalPage,
  RoadmapPage,
} from '@/pages/extra/ExtraPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 15_000,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public landing & marketing routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/community" element={<CommunityShowcasePage />} />
            <Route path="/institutions" element={<InstitutionsPage />} />
            <Route path="/resources" element={<ResourcesPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/onboarding" element={<OnboardingPage />} />

            {/* Authenticated consumer workspace routes */}
            <Route path="/dashboard" element={<DashboardHomePage />} />
            <Route path="/dashboard/community" element={<CommunityPage />} />
            <Route path="/dashboard/explore" element={<ExploreMapPage />} />
            <Route path="/dashboard/journeys" element={<JourneysPage />} />
            <Route path="/dashboard/commute-pods" element={<CommutePodsPage />} />
            <Route path="/dashboard/messages" element={<MessagesPage />} />
            <Route path="/dashboard/events" element={<EventsPage />} />
            <Route path="/dashboard/trust" element={<TrustPage />} />
            <Route path="/dashboard/referrals" element={<ReferralsPage />} />
            <Route path="/dashboard/contributions" element={<ContributionsPage />} />
            <Route path="/dashboard/safety-circles" element={<SafetyCirclesPage />} />
            <Route path="/dashboard/emergency" element={<EmergencyPage />} />
            <Route path="/dashboard/device-continuity" element={<DeviceContinuityPage />} />
            <Route path="/dashboard/voice" element={<VoiceAiPage />} />
            <Route path="/dashboard/reports" element={<ReportsPage />} />
            <Route path="/dashboard/vault" element={<VaultPage />} />
            <Route path="/dashboard/help" element={<HelpPage />} />
            <Route path="/dashboard/settings" element={<SettingsPage />} />

            {/* Institutional routes */}
            <Route path="/institution/dashboard" element={<InstitutionDashboardPage />} />
            <Route path="/institution/cases" element={<InstitutionCasesPage />} />
            <Route path="/institution/analytics" element={<InstitutionAnalyticsPage />} />
            <Route path="/institution/map" element={<InstitutionMapPage />} />
            <Route path="/institution/impact" element={<InstitutionImpactPage />} />

            {/* Additional routes */}
            <Route path="/demo" element={<DemoSandboxPage />} />
            <Route path="/evaluation" element={<EvaluationPortalPage />} />
            <Route path="/roadmap" element={<RoadmapPage />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
