import { lazy, Suspense, useState } from 'react';
import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

import { queryClient } from '../shared/query/queryClient';
import { PhotoActionSheet, PlantsProvider } from '../features/plants';
import { ChatProvider } from '../features/chat';
import { AuthProvider, ProtectedRoute } from '../features/auth';
import { ThemeProvider } from '../shared/ui/context/ThemeProvider';
import { BottomNav } from '../shared/ui/components/BottomNav/BottomNav';
import { Sidebar } from '../shared/ui/components/Sidebar/Sidebar';
import { ErrorBoundary } from '../shared/ui/components/ErrorBoundary/ErrorBoundary';
import { GlobalToast } from '../shared/ui/components/GlobalToast/GlobalToast';
import { PageSkeleton } from '../shared/ui/components/Skeleton/PageSkeleton';

/**
 * Каждая страница — отдельный чанк вместо одного бандла на 650+ кБ: страницу
 * подгружает браузер только когда на неё реально переходят.
 */
const HomePage = lazy(() => import('../pages/HomePage').then((m) => ({ default: m.HomePage })));
const CollectionPage = lazy(() =>
  import('../pages/CollectionPage').then((m) => ({ default: m.CollectionPage })),
);
const CalendarPage = lazy(() =>
  import('../pages/CalendarPage').then((m) => ({ default: m.CalendarPage })),
);
const PlantPage = lazy(() => import('../pages/PlantPage').then((m) => ({ default: m.PlantPage })));
const AuthPage = lazy(() => import('../pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const ProfilePage = lazy(() =>
  import('../pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const LocationsPage = lazy(() =>
  import('../pages/LocationsPage').then((m) => ({ default: m.LocationsPage })),
);
const WishlistPage = lazy(() =>
  import('../pages/WishlistPage').then((m) => ({ default: m.WishlistPage })),
);
const ChatPage = lazy(() => import('../pages/ChatPage').then((m) => ({ default: m.ChatPage })));
const RouteFallback = () => <PageSkeleton />;

/**
 * ≥1024px: постоянный Sidebar слева + контент сдвинут на его ширину (pl-60) и
 * заново центрирован. BottomNav/Sidebar скрывают себя по брейкпоинту каждый сам.
 * Лист «Фото» и чат живут на уровне раскладки: лист открывается из навигации на
 * любом экране, а разговор с помощником не теряется при переходе между вкладками.
 */
const PlantsLayout = () => {
  const [photoOpen, setPhotoOpen] = useState(false);
  const openPhoto = () => setPhotoOpen(true);

  return (
    <PlantsProvider>
      <ChatProvider>
        <Sidebar onPhoto={openPhoto} />
        <div className="relative mx-auto max-w-full pb-28 tablet:max-w-[720px] desktop:max-w-none desktop:pb-8 desktop:pl-60">
          <div className="desktop:mx-auto desktop:max-w-[900px] desktop:px-10 wide:max-w-[1080px]">
            <Outlet />
          </div>
        </div>
        <BottomNav onPhoto={openPhoto} />
        <PhotoActionSheet open={photoOpen} onClose={() => setPhotoOpen(false)} />
      </ChatProvider>
    </PlantsProvider>
  );
};

const AuthLayout = () => (
  <div className="relative mx-auto max-w-full pb-8 tablet:max-w-[720px]">
    <AuthPage />
  </div>
);

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <BrowserRouter>
            <AuthProvider>
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route path="/login" element={<AuthLayout />} />
                  <Route element={<ProtectedRoute />}>
                    <Route element={<PlantsLayout />}>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/collection" element={<CollectionPage />} />
                      <Route path="/calendar" element={<CalendarPage />} />
                      <Route path="/plant/:id" element={<PlantPage />} />
                      <Route path="/profile" element={<ProfilePage />} />
                      <Route path="/locations" element={<LocationsPage />} />
                      <Route path="/wishlist" element={<WishlistPage />} />
                      <Route path="/chat" element={<ChatPage />} />
                    </Route>
                  </Route>
                </Routes>
              </Suspense>
            </AuthProvider>
          </BrowserRouter>
          <GlobalToast />
          <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
