import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppLayout } from '@/layouts/AppLayout';
import { DashboardPage } from '@/pages/DashboardPage';
import { TheoryPage } from '@/pages/TheoryPage';
import { FlashcardPage } from '@/pages/FlashcardPage';
import { PracticePage } from '@/pages/PracticePage';
import { ExamPage } from '@/pages/ExamPage';
import { WrongAnswersPage } from '@/pages/WrongAnswersPage';
import { BookmarksPage } from '@/pages/BookmarksPage';
import { MindmapPage } from '@/pages/MindmapPage';
import { DocumentsPage } from '@/pages/DocumentsPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { SprintPage } from '@/pages/SprintPage';
import { useStudyTimer, useThemeSync } from '@/hooks/useStudyTimer';
import { useStudyStore } from '@/stores/useStudyStore';

export function App() {
  useThemeSync();
  useStudyTimer();
  const theme = useStudyStore((s) => s.settings.theme);

  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        richColors
        theme={theme}
        toastOptions={{
          style: { fontFamily: '"Be Vietnam Pro", Inter, sans-serif' },
        }}
      />
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/theory" element={<Navigate to="/theory/1" replace />} />
          <Route path="/theory/:chapterId" element={<TheoryPage />} />
          <Route path="/flashcards" element={<FlashcardPage />} />
          <Route path="/practice" element={<PracticePage />} />
          <Route path="/exam" element={<ExamPage />} />
          <Route path="/sprint" element={<SprintPage />} />
          <Route path="/wrong-answers" element={<WrongAnswersPage />} />
          <Route path="/bookmarks" element={<BookmarksPage />} />
          <Route path="/mindmap" element={<MindmapPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
