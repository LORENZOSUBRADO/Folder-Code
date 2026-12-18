import {
  Clock,
  Code2,
  Files,
  FolderKanban,
  Globe,
  LayoutDashboard,
  Settings,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { AppSettings, SidebarSection } from '../types';

interface SidebarProps {
  activeSection: SidebarSection;
  onSelectSection: (section: SidebarSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  counts: {
    allFiles: number;
    projects: number;
    recent: number;
    favorites: number;
    trash: number;
  };
  settings: AppSettings;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
  counts,
  settings,
}: SidebarProps) {
  const navItems: {
    id: SidebarSection;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'all-files', label: 'All Files', icon: Files, count: counts.allFiles },
    { id: 'projects', label: 'My Projects', icon: FolderKanban, count: counts.projects },
    { id: 'editor', label: 'Code Studio', icon: Code2 },
    { id: 'portal', label: 'Website Portal', icon: Globe },
    { id: 'recent', label: 'Recent Files', icon: Clock, count: counts.recent },
    { id: 'favorites', label: 'Favorites', icon: Star, count: counts.favorites },
    { id: 'trash', label: 'Trash', icon: Trash2, count: counts.trash },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const initials =
    settings.profileName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'DV';

  const handleNav = (id: SidebarSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#F4F9FF] border-r border-sky-100 w-60 select-none">
      {/* Brand */}
      <div className="h-14 px-4 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-lg"
        >
          <div className="w-7 h-7 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
            <Code2 className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            CodeVault
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-slate-500 hover:bg-sky-100/70"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Chrome Files Navigation Rail */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1" aria-label="Workspace navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full min-h-[40px] px-3.5 py-2 rounded-full flex items-center justify-between gap-2 text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-sky-100 text-sky-900'
                  : 'text-slate-700 hover:bg-white/80 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-sky-700' : 'text-slate-500'}`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span
                  className={`text-xs font-mono tabular-nums ${
                    active ? 'text-sky-700' : 'text-slate-400'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Profile Section */}
      <div className="p-3 border-t border-sky-100 shrink-0">
        <button
          type="button"
          onClick={() => handleNav('settings')}
          className="w-full p-2 rounded-full hover:bg-white/80 transition-colors flex items-center gap-3 text-left"
        >
          <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-800 text-xs font-semibold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-900 truncate">{settings.profileName}</p>
            <p className="text-[11px] text-slate-500 truncate">{settings.profileRole}</p>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
