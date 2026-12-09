import { lazy, Suspense } from "react"
import { BrowserRouter, Route, Routes } from "react-router-dom"
import { AppShell } from "./components/layout/AppShell"
import { ErrorBoundary } from "./components/ui/ErrorBoundary"
import { AboutPage, FavoritesPage, HelpPage, NotFoundPage, RulesPage } from "./pages/SimplePages"
import { AdminPage } from "./pages/AdminPage"
import { AuthPage } from "./pages/AuthPage"
import { ChatPage } from "./pages/ChatPage"
import { EventFormPage } from "./pages/EventFormPage"
import { EventPage } from "./pages/EventPage"
import { EventsPage } from "./pages/EventsPage"
import { HomePage } from "./pages/HomePage"
import { ListingFormPage } from "./pages/ListingFormPage"
import { MarketPage } from "./pages/MarketPage"
import { MeetPage, NeighborsPage } from "./pages/NeighborsPage"
import { NotificationsPage } from "./pages/NotificationsPage"
import { ProfilePage } from "./pages/ProfilePage"
import { AuthProvider } from "./state/AuthProvider"
import { SeasonProvider } from "./state/SeasonProvider"
import { SettingsProvider } from "./state/SettingsProvider"

const MapPage = lazy(() => import("./pages/MapPage").then((module) => ({ default: module.MapPage })))

export const App = () => (
  <ErrorBoundary>
    <SettingsProvider>
      <SeasonProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppShell>
              <Suspense fallback={<p className="text-lg">Открываем…</p>}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/map" element={<MapPage />} />
                  <Route path="/neighbors" element={<NeighborsPage />} />
                  <Route path="/meet" element={<MeetPage />} />
                  <Route path="/events" element={<EventsPage />} />
                  <Route path="/events/new" element={<EventFormPage />} />
                  <Route path="/events/:id/edit" element={<EventFormPage />} />
                  <Route path="/events/:id" element={<EventPage />} />
                  <Route path="/chat" element={<ChatPage />} />
                  <Route path="/market" element={<MarketPage />} />
                  <Route path="/market/new" element={<ListingFormPage />} />
                  <Route path="/market/:id/edit" element={<ListingFormPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/rules" element={<RulesPage />} />
                  <Route path="/help" element={<HelpPage />} />
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/favorites" element={<FavoritesPage />} />
                  <Route path="/admin" element={<AdminPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </AppShell>
          </BrowserRouter>
        </AuthProvider>
      </SeasonProvider>
    </SettingsProvider>
  </ErrorBoundary>
)
