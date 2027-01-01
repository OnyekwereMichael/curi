import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';
const PrivacyPolicy = lazy(() => import('./pages/legal/PrivacyPolicy').then((m) => ({ default: m.PrivacyPolicy })));
const UnsubscribedPage = lazy(() => import('./pages/Unsubscribed').then((m) => ({ default: m.UnsubscribedPage })));
const TermsOfService = lazy(() => import('./pages/legal/TermsOfService').then((m) => ({ default: m.TermsOfService })));
import { SplashScreen } from './pages/splash/Splash';
import { SignupScreen } from './pages/sign-up/signup';
import { LoginScreen } from './pages/login/login';
const CheckEmailScreen = lazy(() => import('./pages/check-email/CheckEmail').then((m) => ({ default: m.CheckEmailScreen })));
const ForgotPasswordScreen = lazy(() => import('./pages/forgot-password/ForgotPassword').then((m) => ({ default: m.ForgotPasswordScreen })));
const ResetPasswordScreen = lazy(() => import('./pages/reset-password/ResetPassword').then((m) => ({ default: m.ResetPasswordScreen })));
const InstallNudge = lazy(() => import('./pages/install-nudge/InstallNudge').then((m) => ({ default: m.InstallNudge })));
const NotificationPermission = lazy(() => import('./pages/notification-permission/NotificationPermission').then((m) => ({ default: m.NotificationPermission })));
import { HomeScreen } from './pages/home/Home';
const WordFocusScreen = lazy(() => import('./pages/learn/WordFocus').then((m) => ({ default: m.WordFocusScreen })));
const FactFocusScreen = lazy(() => import('./pages/learn/FactFocus').then((m) => ({ default: m.FactFocusScreen })));
const ProgressPage = lazy(() => import('./pages/progress/Progress').then((m) => ({ default: m.ProgressPage })));
const ProfilePage = lazy(() => import('./pages/profile/Profile').then((m) => ({ default: m.ProfilePage })));
const LearningPlanSettingsPage = lazy(() => import('./pages/settings/plan/LearningPlanSettings').then((m) => ({ default: m.LearningPlanSettingsPage })));
const PlanWhenPage = lazy(() => import('./pages/settings/plan/PlanWhen').then((m) => ({ default: m.PlanWhenPage })));
import { NotFoundPage } from './pages/NotFound';
const WordStylePage = lazy(() => import('./pages/onboarding/WordStyle').then((m) => ({ default: m.WordStylePage })));
const LevelPage = lazy(() => import('./pages/onboarding/Level').then((m) => ({ default: m.LevelPage })));
const WordsPerDayPage = lazy(() => import('./pages/onboarding/WordsPerDay').then((m) => ({ default: m.WordsPerDayPage })));
const FactTopicsPage = lazy(() => import('./pages/onboarding/FactTopics').then((m) => ({ default: m.FactTopicsPage })));
const GoalReminderPage = lazy(() => import('./pages/onboarding/GoalReminder').then((m) => ({ default: m.GoalReminderPage })));
const PlanSummaryPage = lazy(() => import('./pages/onboarding/PlanSummary').then((m) => ({ default: m.PlanSummaryPage })));
const ReviewSessionPage = lazy(() => import('./pages/review/ReviewSession').then((m) => ({ default: m.ReviewSessionPage })));
const PlayHubPage = lazy(() => import('./pages/play/PlayHub').then((m) => ({ default: m.PlayHubPage })));
const WordDuelPage = lazy(() => import('./pages/play/WordDuel').then((m) => ({ default: m.WordDuelPage })));
const FactOrFictionPage = lazy(() => import('./pages/play/FactOrFiction').then((m) => ({ default: m.FactOrFictionPage })));
const WordPotPage = lazy(() => import('./pages/play/WordPot').then((m) => ({ default: m.WordPotPage })));
const AiDuelPage = lazy(() => import('./pages/play/AiDuel').then((m) => ({ default: m.AiDuelPage })));
const DailyChallengePage = lazy(() => import('./pages/play/DailyChallenge').then((m) => ({ default: m.DailyChallengePage })));
const FriendsPage = lazy(() => import('./pages/friends/Friends').then((m) => ({ default: m.FriendsPage })));
const LeaderboardPage = lazy(() => import('./pages/leaderboard/Leaderboard').then((m) => ({ default: m.LeaderboardPage })));
import { ToastProvider } from './components/ui/Toast';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { PreferencesEffects } from './components/PreferencesEffects';
import { ProtectedRoute } from './components/ProtectedRoute';
import { FlowLayout } from './components/flow/FlowLayout';
import { GlobalLoader, PageLoader } from './components/ui/GlobalLoader';
const CollectionPage = lazy(() => import('./pages/collections/CollectionPage').then((m) => ({ default: m.CollectionPage })));
const GemStorePage = lazy(() => import('./pages/store/GemStore').then((m) => ({ default: m.GemStorePage })));
const WardrobePage = lazy(() => import('./pages/store/Wardrobe').then((m) => ({ default: m.WardrobePage })));
const VaultPage = lazy(() => import('./pages/store/Vault').then((m) => ({ default: m.VaultPage })));
const WordOfTheDayPage = lazy(() => import('./pages/store/WordOfTheDay').then((m) => ({ default: m.WordOfTheDayPage })));
const ThemeSetterPage = lazy(() => import('./pages/store/ThemeSetter').then((m) => ({ default: m.ThemeSetterPage })));
const DeepDivePage = lazy(() => import('./pages/store/DeepDive').then((m) => ({ default: m.DeepDivePage })));
const QuestionMasterPage = lazy(() => import('./pages/store/QuestionMaster').then((m) => ({ default: m.QuestionMasterPage })));
const CouncilPage = lazy(() => import('./pages/store/Council').then((m) => ({ default: m.CouncilPage })));
const ChampionRoomPage = lazy(() => import('./pages/store/ChampionRoom').then((m) => ({ default: m.ChampionRoomPage })));
const HallOfFamePage = lazy(() => import('./pages/HallOfFame').then((m) => ({ default: m.HallOfFamePage })));
const SettingsPage = lazy(() => import('./pages/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const AdminPrizes = lazy(() => import('./pages/admin/AdminPrizes').then((m) => ({ default: m.AdminPrizes })));
const AdminWinnerReview = lazy(() => import('./pages/admin/AdminWinnerReview').then((m) => ({ default: m.AdminWinnerReview })));
const AdminPrizePreview = lazy(() => import('./pages/admin/AdminPrizePreview').then((m) => ({ default: m.AdminPrizePreview })));
const AdminGems = lazy(() => import('./pages/admin/AdminGems').then((m) => ({ default: m.AdminGems })));
const DictionaryPage = lazy(() => import('./pages/dictionary/DictionaryPage').then((m) => ({ default: m.DictionaryPage })));
const StoriesPage = lazy(() => import('./pages/stories/Stories').then((m) => ({ default: m.StoriesPage })));
const MembershipPage = lazy(() => import('./pages/membership/MembershipPage').then((m) => ({ default: m.MembershipPage })));
const TalkPage = lazy(() => import('./pages/talk/TalkPage').then((m) => ({ default: m.TalkPage })));
const ExamCentrePage = lazy(() => import('./pages/exams/ExamCentrePage').then((m) => ({ default: m.ExamCentrePage })));
const TutorPage = lazy(() => import('./pages/tutor/TutorPage').then((m) => ({ default: m.TutorPage })));
const KidsPage = lazy(() => import('./pages/kids/KidsPage').then((m) => ({ default: m.KidsPage })));
const FamilyPage = lazy(() => import('./pages/family/FamilyPage').then((m) => ({ default: m.FamilyPage })));
const MysteriesPage = lazy(() => import('./pages/talk/MysteriesPage').then((m) => ({ default: m.MysteriesPage })));
const DrillPage = lazy(() => import('./pages/talk/DrillPage').then((m) => ({ default: m.DrillPage })));
const JambPage = lazy(() => import('./pages/jamb/JambPage').then((m) => ({ default: m.JambPage })));
const StudyPlanPage = lazy(() => import('./pages/study/StudyPlanPage').then((m) => ({ default: m.StudyPlanPage })));
const SnapPage = lazy(() => import('./pages/snap/SnapPage').then((m) => ({ default: m.SnapPage })));
const ReadingRoomPage = lazy(() => import('./pages/reading/ReadingRoomPage').then((m) => ({ default: m.ReadingRoomPage })));
const GoalsPage = lazy(() => import('./pages/goals/GoalsPage').then((m) => ({ default: m.GoalsPage })));
const GoalPackPage = lazy(() => import('./pages/goals/GoalPackPage').then((m) => ({ default: m.GoalPackPage })));
const RealTalkPage = lazy(() => import('./pages/talk/RealTalkPage').then((m) => ({ default: m.RealTalkPage })));
const BlunderPage = lazy(() => import('./pages/talk/BlunderPage').then((m) => ({ default: m.BlunderPage })));

/** The tabs people switch between: fetch their code while the app is idle, so a tap opens them at once. */
const TAB_PAGES = [
  () => import('./pages/collections/CollectionPage'),
  () => import('./pages/play/PlayHub'),
  () => import('./pages/leaderboard/Leaderboard'),
  () => import('./pages/progress/Progress'),
  () => import('./pages/profile/Profile'),
];

function App() {
  useEffect(() => {
    const timer = setTimeout(() => TAB_PAGES.forEach((load) => void load().catch(() => {})), 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <ThemeProvider>
      <PreferencesEffects>
      <ToastProvider>
        <AuthProvider>
          <Router>
            <GlobalLoader />
            <Suspense fallback={<div className="min-h-screen bg-paper" aria-busy="true"><PageLoader /></div>}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/unsubscribed" element={<UnsubscribedPage />} />
              <Route path="/terms" element={<TermsOfService />} />
              {/* Sign-up → onboarding: these share the animated screen transitions. */}
              <Route element={<FlowLayout />}>
                <Route path="/welcome" element={<SplashScreen />} />
                <Route path="/signup" element={<SignupScreen />} />
                <Route path="/login" element={<LoginScreen />} />
                {/* Public route — no session exists yet at this point, so it can't be behind ProtectedRoute */}
                <Route path="/check-email" element={<CheckEmailScreen />} />
                <Route path="/forgot-password" element={<ForgotPasswordScreen />} />
                {/* Public route — Supabase signs the browser into a one-off recovery session when
                    this link is opened, so there's no normal session to gate this behind yet. */}
                <Route path="/reset-password" element={<ResetPasswordScreen />} />
                <Route path="/onboarding/word-style" element={<ProtectedRoute><WordStylePage /></ProtectedRoute>} />
                <Route path="/onboarding/level" element={<ProtectedRoute><LevelPage /></ProtectedRoute>} />
                <Route path="/onboarding/words-per-day" element={<ProtectedRoute><WordsPerDayPage /></ProtectedRoute>} />
                <Route path="/onboarding/fact-topics" element={<ProtectedRoute><FactTopicsPage /></ProtectedRoute>} />
                <Route path="/onboarding/goal-reminder" element={<ProtectedRoute><GoalReminderPage /></ProtectedRoute>} />
                <Route path="/onboarding/plan" element={<ProtectedRoute><PlanSummaryPage /></ProtectedRoute>} />
                <Route path="/install-nudge" element={<ProtectedRoute><InstallNudge /></ProtectedRoute>} />
                <Route path="/notification-permission" element={<ProtectedRoute><NotificationPermission /></ProtectedRoute>} />
              </Route>
              <Route path="/home" element={<ProtectedRoute><HomeScreen /></ProtectedRoute>} />
              <Route path="/learn/word" element={<ProtectedRoute><WordFocusScreen /></ProtectedRoute>} />
              <Route path="/learn/fact" element={<ProtectedRoute><FactFocusScreen /></ProtectedRoute>} />
              <Route path="/progress" element={<ProtectedRoute><ProgressPage /></ProtectedRoute>} />
              <Route path="/collection" element={<ProtectedRoute><CollectionPage /></ProtectedRoute>} />
              <Route path="/collection/review" element={<ProtectedRoute><ReviewSessionPage /></ProtectedRoute>} />
              <Route path="/dictionary" element={<ProtectedRoute><DictionaryPage /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
              <Route path="/settings/plan" element={<ProtectedRoute><LearningPlanSettingsPage /></ProtectedRoute>} />
              <Route path="/settings/plan/when" element={<ProtectedRoute><PlanWhenPage /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
              <Route path="/play" element={<ProtectedRoute><PlayHubPage /></ProtectedRoute>} />
              <Route path="/play/daily" element={<ProtectedRoute><DailyChallengePage /></ProtectedRoute>} />
              <Route path="/play/word-pot" element={<ProtectedRoute><WordPotPage /></ProtectedRoute>} />
              <Route path="/play/duel-ai" element={<ProtectedRoute><AiDuelPage /></ProtectedRoute>} />
              <Route path="/play/fof/:code" element={<ProtectedRoute><FactOrFictionPage /></ProtectedRoute>} />
              <Route path="/play/:code" element={<ProtectedRoute><WordDuelPage /></ProtectedRoute>} />
              <Route path="/leaderboard" element={<ProtectedRoute><LeaderboardPage /></ProtectedRoute>} />
              <Route path="/friends" element={<ProtectedRoute><FriendsPage /></ProtectedRoute>} />
              <Route path="/store" element={<ProtectedRoute><GemStorePage /></ProtectedRoute>} />
              <Route path="/store/frames" element={<ProtectedRoute><WardrobePage /></ProtectedRoute>} />
              <Route path="/hall-of-fame" element={<ProtectedRoute><HallOfFamePage /></ProtectedRoute>} />
              <Route path="/store/vault" element={<ProtectedRoute><VaultPage /></ProtectedRoute>} />
              <Route path="/store/word-of-the-day" element={<ProtectedRoute><WordOfTheDayPage /></ProtectedRoute>} />
              <Route path="/store/theme-setter" element={<ProtectedRoute><ThemeSetterPage /></ProtectedRoute>} />
              <Route path="/store/deep-dive" element={<ProtectedRoute><DeepDivePage /></ProtectedRoute>} />
              <Route path="/store/question-master" element={<ProtectedRoute><QuestionMasterPage /></ProtectedRoute>} />
              <Route path="/store/council" element={<ProtectedRoute><CouncilPage /></ProtectedRoute>} />
              <Route path="/store/champion-room" element={<ProtectedRoute><ChampionRoomPage /></ProtectedRoute>} />
              <Route path="/stories" element={<ProtectedRoute><StoriesPage /></ProtectedRoute>} />
              <Route path="/talk" element={<ProtectedRoute><TalkPage /></ProtectedRoute>} />
              <Route path="/exams" element={<ProtectedRoute><ExamCentrePage /></ProtectedRoute>} />
              <Route path="/tutor" element={<ProtectedRoute><TutorPage /></ProtectedRoute>} />
              <Route path="/kids" element={<ProtectedRoute><KidsPage /></ProtectedRoute>} />
              <Route path="/family" element={<ProtectedRoute><FamilyPage /></ProtectedRoute>} />
              <Route path="/mysteries" element={<ProtectedRoute><MysteriesPage /></ProtectedRoute>} />
              <Route path="/drill" element={<ProtectedRoute><DrillPage /></ProtectedRoute>} />
              <Route path="/jamb" element={<ProtectedRoute><JambPage /></ProtectedRoute>} />
              <Route path="/plan" element={<ProtectedRoute><StudyPlanPage /></ProtectedRoute>} />
              <Route path="/snap" element={<ProtectedRoute><SnapPage /></ProtectedRoute>} />
              <Route path="/reading" element={<ProtectedRoute><ReadingRoomPage /></ProtectedRoute>} />
              <Route path="/goals" element={<ProtectedRoute><GoalsPage /></ProtectedRoute>} />
              <Route path="/goals/:pack" element={<ProtectedRoute><GoalPackPage /></ProtectedRoute>} />
              <Route path="/talk/real" element={<ProtectedRoute><RealTalkPage /></ProtectedRoute>} />
              <Route path="/talk/blunder" element={<ProtectedRoute><BlunderPage /></ProtectedRoute>} />
              <Route path="/membership" element={<ProtectedRoute><MembershipPage /></ProtectedRoute>} />

              <Route path="/admin/prizes" element={<ProtectedRoute><AdminPrizes /></ProtectedRoute>} />
              <Route path="/admin/gems" element={<ProtectedRoute><AdminGems /></ProtectedRoute>} />
              <Route path="/admin/prize-preview" element={<ProtectedRoute><AdminPrizePreview /></ProtectedRoute>} />
              <Route path="/admin/review"element={<ProtectedRoute><AdminWinnerReview /></ProtectedRoute>} />
              <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
              <Route path="/admin/activity" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            </Suspense>
          </Router>
        </AuthProvider>
      </ToastProvider>
      </PreferencesEffects>
    </ThemeProvider>
  );
}

export default App;