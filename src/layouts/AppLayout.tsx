import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  BookOpen,
  Layers,
  ListChecks,
  FileCheck2,
  AlertTriangle,
  Bookmark,
  Network,
  FileText,
  BarChart3,
  Settings,
  Zap,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Search,
  Maximize2,
  Minimize2,
  Menu,
  X,
  Flame,
} from 'lucide-react';
import { useStudyStore } from '@/stores/useStudyStore';
import { searchAllContent, type GlobalSearchResult } from '@/services/dataService';
import { calculateStreak } from '@/utils/quizHelpers';
import { cn } from '@/utils/cn';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { Badge } from '@/components/ui/Badge';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: number;
}

export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    settings,
    updateSettings,
    toggleTheme,
    focusMode,
    toggleFocusMode,
    wrongAnswers,
    questionBookmarks,
    sectionBookmarks,
    dailyActivity,
  } = useStudyStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const activeWrongCount = Object.values(wrongAnswers).filter((w) => !w.mastered).length;
  const bookmarkCount = questionBookmarks.length + sectionBookmarks.length;
  const streak = calculateStreak(dailyActivity);

  const navItems: NavItem[] = [
    { to: '/', label: 'Tổng quan', icon: LayoutDashboard },
    { to: '/theory', label: 'Học lý thuyết', icon: BookOpen },
    { to: '/flashcards', label: 'Flashcard', icon: Layers },
    { to: '/practice', label: 'Luyện trắc nghiệm', icon: ListChecks },
    { to: '/exam', label: 'Thi thử', icon: FileCheck2 },
    { to: '/sprint', label: 'Ôn thi nước rút', icon: Zap },
    {
      to: '/wrong-answers',
      label: 'Câu trả lời sai',
      icon: AlertTriangle,
      badge: activeWrongCount > 0 ? activeWrongCount : undefined,
    },
    {
      to: '/bookmarks',
      label: 'Đã đánh dấu',
      icon: Bookmark,
      badge: bookmarkCount > 0 ? bookmarkCount : undefined,
    },
    { to: '/mindmap', label: 'Sơ đồ tư duy', icon: Network },
    { to: '/documents', label: 'Tài liệu gốc', icon: FileText },
    { to: '/analytics', label: 'Thống kê', icon: BarChart3 },
    { to: '/settings', label: 'Cài đặt', icon: Settings },
  ];

  // Phím tắt Ctrl+K mở tìm kiếm toàn bộ tài liệu
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape' && focusMode) {
        toggleFocusMode();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusMode, toggleFocusMode]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const searchResults: GlobalSearchResult[] =
    searchQuery.trim().length >= 2 ? searchAllContent(searchQuery, 25) : [];

  const handleSelectSearchResult = (item: GlobalSearchResult) => {
    setSearchOpen(false);
    setSearchQuery('');
    if (item.type === 'section' && item.sectionId) {
      navigate(`/theory/${item.chapterId}?section=${encodeURIComponent(item.sectionId)}`);
    } else if (item.type === 'definition') {
      navigate(`/theory/${item.chapterId}?mode=summary`);
    } else if (item.type === 'flashcard') {
      navigate(`/flashcards?chapter=${item.chapterId}`);
    } else {
      navigate(`/practice?chapter=${item.chapterId}&q=${encodeURIComponent(item.id)}`);
    }
  };

  const collapsed = settings.sidebarCollapsed;

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      {/* Desktop Sidebar */}
      {!focusMode && (
        <aside
          className={cn(
            'sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-card/95 backdrop-blur-sm transition-all duration-200 lg:flex',
            collapsed ? 'w-[76px]' : 'w-[252px]'
          )}
        >
          {/* Logo Header */}
          <div className="flex h-16 items-center justify-between border-b border-border px-4">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2.5 overflow-hidden text-left"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
                <BookOpen className="h-5 w-5" />
              </div>
              {!collapsed && (
                <div className="truncate">
                  <div className="text-sm font-bold tracking-tight">CNXHKH Study</div>
                  <div className="text-[11px] text-muted-foreground">Ôn thi chuẩn Slide VKU</div>
                </div>
              )}
            </button>
            {!collapsed && (
              <button
                onClick={() => updateSettings({ sidebarCollapsed: true })}
                title="Thu gọn thanh bên"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-slate-100 hover:text-foreground dark:hover:bg-slate-800"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Nav Links */}
          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                      collapsed && 'justify-center px-2',
                      isActive
                        ? 'bg-primary/10 text-primary dark:bg-primary/15 dark:text-indigo-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                    )
                  }
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                  {!collapsed && item.badge !== undefined && (
                    <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Bottom Collapse Expand */}
          {collapsed && (
            <div className="border-t border-border p-3 flex justify-center">
              <button
                onClick={() => updateSettings({ sidebarCollapsed: false })}
                title="Mở rộng thanh bên"
                className="rounded-xl p-2 text-muted-foreground hover:bg-slate-100 hover:text-foreground dark:hover:bg-slate-800"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            </div>
          )}
        </aside>
      )}

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && !focusMode && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-border bg-card shadow-2xl lg:hidden"
            >
              <div className="flex h-16 items-center justify-between border-b border-border px-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">CNXHKH Study</div>
                    <div className="text-[11px] text-muted-foreground">7 chương · 400 câu hỏi</div>
                  </div>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1 overflow-y-auto p-3">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-primary/10 text-primary dark:bg-primary/15 dark:text-indigo-300'
                            : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/70'
                        )
                      }
                    >
                      <Icon className="h-[18px] w-[18px] shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      {item.badge !== undefined && (
                        <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/85 px-4 backdrop-blur-md lg:px-6">
          <div className="flex items-center gap-2.5">
            {!focusMode && (
              <button
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Mở menu"
                className="rounded-xl p-2 text-muted-foreground hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
            )}
            {focusMode && (
              <div className="flex items-center gap-2">
                <span className="inline-flex h-2 w-2 rounded-full bg-success" />
                <span className="text-sm font-semibold">Chế độ tập trung</span>
              </div>
            )}
            <button
              onClick={() => setSearchOpen(true)}
              className="flex h-9 items-center gap-2 rounded-xl border border-border bg-background px-3 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground sm:w-64 md:w-80"
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="truncate text-xs sm:text-sm">Tìm kiến thức, thuật ngữ, câu hỏi...</span>
              <kbd className="ml-auto hidden rounded-md border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-block">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {streak > 0 && (
              <div
                title={`Chuỗi ${streak} ngày học liên tiếp`}
                className="hidden items-center gap-1.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400 sm:flex"
              >
                <Flame className="h-3.5 w-3.5" />
                <span>{streak} ngày</span>
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={toggleFocusMode}
              title={focusMode ? 'Thoát chế độ tập trung (Esc)' : 'Bật chế độ tập trung toàn màn hình'}
              className="hidden sm:inline-flex"
            >
              {focusMode ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>Thoát tập trung</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Tập trung</span>
                </>
              )}
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              title={settings.theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            >
              {settings.theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-600" />
              )}
            </Button>
          </div>
        </header>

        {/* Page Outlet with smooth transition */}
        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 lg:px-8">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Global Search Modal */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden">
          <DialogHeader className="sr-only">
            <DialogTitle>Tìm kiếm toàn bộ tài liệu CNXHKH</DialogTitle>
          </DialogHeader>
          <div className="flex items-center gap-2.5 border-b border-border px-4 py-3.5">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Nhập từ khóa (VD: sứ mệnh lịch sử, dân chủ, quá độ, 1917, gia đình hạt nhân)..."
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <div className="max-h-[60vh] overflow-y-auto p-3">
            {searchQuery.trim().length < 2 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                Nhập tối thiểu 2 ký tự để tìm xuyên suốt 7 chương lý thuyết, định nghĩa, flashcard và 400 câu hỏi trắc nghiệm.
              </div>
            ) : searchResults.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                Không tìm thấy kết quả phù hợp cho &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              <div className="space-y-1.5">
                {searchResults.map((res) => (
                  <button
                    key={`${res.type}-${res.id}`}
                    onClick={() => handleSelectSearchResult(res)}
                    className="flex w-full flex-col gap-1 rounded-xl border border-transparent p-3 text-left transition-colors hover:border-border hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground line-clamp-1">
                        {res.title}
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge
                          variant={
                            res.type === 'section'
                              ? 'default'
                              : res.type === 'definition'
                                ? 'secondary'
                                : res.type === 'flashcard'
                                  ? 'warning'
                                  : 'success'
                          }
                        >
                          {res.type === 'section'
                            ? 'Lý thuyết'
                            : res.type === 'definition'
                              ? 'Định nghĩa'
                              : res.type === 'flashcard'
                                ? 'Flashcard'
                                : 'Câu hỏi'}
                        </Badge>
                        <span className="text-[11px] text-muted-foreground">
                          Tr. {res.sourcePage}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{res.snippet}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
