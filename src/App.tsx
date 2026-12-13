import { lazy, Suspense } from "react"
import { BrowserRouter, Route, Routes } from "react-router-dom"
import { AppShell } from "./components/layout/AppShell"
import { ErrorBoundary } from "./components/ui/ErrorBoundary"
import { AboutPage, FavoritesPage, HelpPage, NotFoundPage, RulesPage } from "./pages/SimplePages"
import { AuthPage } from "./pages/AuthPage"
import { ChatPage } from "./pages/ChatPage"
import { EventPage } from "./pages/EventPage"
import { EventsPage } from "./pages/EventsPage"
import { HomePage } from "./pages/HomePage"
import { ListingFormPage } from "./pages/ListingFormPage"
import { MarketPage } from "./pages/MarketPage"
import { NeighborPage } from "./pages/NeighborPage"
import { MeetPage, NeighborsPage } from "./pages/NeighborsPage"
import { NotificationsPage } from "./pages/NotificationsPage"
import { ThanksPage } from "./pages/ThanksPage"
import { AuthProvider } from "./state/AuthProvider"
import { SettingsProvider } from "./state/SettingsProvider"

const MapPage = lazy(() => import("./pages/MapPage").then((module) => ({ default: module.MapPage })))
const EventFormPage = lazy(() => import("./pages/EventFormPage").then((module) => ({ default: module.EventFormPage })))
const ProfilePage = lazy(() => import("./pages/ProfilePage").then((module) => ({ default: module.ProfilePage })))

export const App = () => (
  <ErrorBoundary>
    <SettingsProvider>
      <AuthProvider>
          <BrowserRouter>
            <AppShell>
              <Suspense fallback={<p className="text-lg">Открываем…</p>}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/map" element={<MapPage />} />
                  <Route path="/neighbors" element={<NeighborsPage />} />
                  <Route path="/neighbors/:id" element={<NeighborPage />} />
                  <Route path="/meet" element={<MeetPage />} />
                  <Route path="/events" element={<EventsPage />} />
                  <Route path="/events/new" element={<EventFormPage />} />
                  <Route path="/events/:id/edit" element={<EventFormPage />} />
                  <Route path="/events/:id" element={<EventPage />} />
                  <Route path="/market" element={<MarketPage />} />
                  <Route path="/market/new" element={<ListingFormPage />} />
                  <Route path="/market/:id/edit" element={<ListingFormPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/rules" element={<RulesPage />} />
                  <Route path="/help" element={<HelpPage />} />
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/chats/:peerId" element={<ChatPage />} />
                  <Route path="/favorites" element={<FavoritesPage />} />
                  <Route path="/thanks" element={<ThanksPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </AppShell>
          </BrowserRouter>
      </AuthProvider>
    </SettingsProvider>
  </ErrorBoundary>
)
