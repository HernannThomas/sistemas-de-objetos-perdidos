import React from 'react';
import { Plus, LogOut, MessageSquare } from 'lucide-react';
import { SessionUser, AppNotification } from '../types/custody';
import { NotificationCenterBell } from './NotificationCenterBell';

interface HeaderProps {
  currentUser: SessionUser;
  activeTab: 'queue' | 'lockers' | 'audit' | 'citizen_reports' | 'users' | 'database';
  onTabChange: (tab: 'queue' | 'lockers' | 'audit' | 'citizen_reports' | 'users' | 'database') => void;
  onOpenIntakeModal: () => void;
  onLogout: () => void;
  onGoToLanding?: () => void;
  inCustodyCount: number;
  lockedCount: number;
  citizenReportsCount: number;
  notifications: AppNotification[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onOpenChat: (threadId?: string, threadTitle?: string) => void;
  totalMessagesCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  activeTab,
  onTabChange,
  onOpenIntakeModal,
  onLogout,
  onGoToLanding,
  inCustodyCount,
  citizenReportsCount,
  notifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onOpenChat,
  totalMessagesCount,
}) => {
  const tabs: Array<{ id: HeaderProps['activeTab']; label: string; adminOnly?: boolean }> = [
    { id: 'queue', label: `Objetos (${inCustodyCount})` },
    { id: 'lockers', label: 'Casilleros' },
    { id: 'citizen_reports', label: `Reportes (${citizenReportsCount})` },
    { id: 'audit', label: 'Auditoría' },
    { id: 'users', label: 'Usuarios', adminOnly: true },
    { id: 'database', label: 'Base de Datos' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      {/* Barra superior principal */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 h-16">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onGoToLanding}
            className="text-[17px] font-semibold tracking-tight text-slate-950 flex items-center gap-2 cursor-pointer"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-[#0700ff]" />
            <span>Custodia.Space</span>
          </button>
          <span className="hidden sm:inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
            {currentUser.role === 'admin' ? 'Administrador' : 'Custodio'}
          </span>
        </div>

        {/* Acciones rápidas */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenChat()}
            className="flex items-center gap-1.5 rounded-full border border-slate-200 hover:border-slate-900 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition cursor-pointer"
          >
            <MessageSquare className="h-3.5 w-3.5 text-[#0700ff]" />
            <span className="hidden sm:inline">Chat ({totalMessagesCount})</span>
          </button>

          <NotificationCenterBell
            currentUser={currentUser}
            notifications={notifications}
            onMarkAsRead={onMarkNotificationRead}
            onMarkAllAsRead={onMarkAllNotificationsRead}
            onOpenChatThread={(threadId, title) => onOpenChat(threadId, title)}
          />

          <button
            type="button"
            onClick={onOpenIntakeModal}
            className="flex items-center gap-1.5 rounded-full bg-[#0700ff] hover:bg-blue-700 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nuevo Objeto</span>
          </button>

          <div className="hidden md:flex items-center gap-2 pl-2 ml-1 border-l border-slate-200">
            <span className="text-xs font-medium text-slate-700 truncate max-w-[140px]">
              {currentUser.name}
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="Cerrar Sesión"
            aria-label="Cerrar Sesión"
            className="rounded-full border border-slate-200 hover:border-slate-900 p-2 text-slate-700 transition cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Barra secundaria limpia de pestañas */}
      <div className="border-t border-slate-100 bg-slate-50/70">
        <nav className="mx-auto max-w-7xl px-4 sm:px-6 flex items-center gap-1.5 overflow-x-auto py-2">
          {tabs
            .filter((t) => !t.adminOnly || currentUser.role === 'admin')
            .map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-slate-950 text-white'
                    : 'text-slate-600 hover:bg-white hover:text-slate-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
        </nav>
      </div>
    </header>
  );
};
