import React from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  X,
  Inbox,
  Clock,
} from 'lucide-react';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  category: 'message' | 'announcement' | 'loan' | 'order' | 'wallet' | 'system';
  linkTab?: string;
  linkRoomId?: string;
  linkOrderId?: string;
}

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkRead: (id: string, isRead: boolean) => void;
  onDelete: (id: string) => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onOpenLink?: (item: NotificationItem) => void;
}

export const NotificationCenterModal: React.FC<NotificationCenterProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkRead,
  onDelete,
  onMarkAllRead,
  onClearAll,
  onOpenLink,
}) => {
  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <Bell className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-black">Notification Center</h3>
              <p className="text-[11px] text-blue-100 tabular-nums">{unreadCount} unread notification{unreadCount === 1 ? '' : 's'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Toolbar */}
        {notifications.length > 0 && (
          <div className="px-6 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 min-h-[36px]"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Mark all as read
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="font-bold text-rose-600 dark:text-rose-400 hover:underline inline-flex items-center gap-1 min-h-[36px]"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear all notifications
            </button>
          </div>
        )}

        {/* Notification List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {notifications.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center">
                <Inbox className="w-7 h-7" />
              </div>
              <div className="text-sm font-bold text-slate-700 dark:text-slate-300">All caught up!</div>
              <p className="text-xs text-slate-500">You have no new notifications right now.</p>
            </div>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                className={`p-4 rounded-2xl border transition-all space-y-2 ${
                  item.isRead
                    ? 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 opacity-85'
                    : 'bg-blue-50/60 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800/70 shadow-xs'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      {!item.isRead && (
                        <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400 shrink-0" />
                      )}
                      <h4 className="text-xs font-black text-slate-950 dark:text-white">{item.title}</h4>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{item.message}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onMarkRead(item.id, !item.isRead)}
                      title={item.isRead ? 'Mark as Unread' : 'Mark as Read'}
                      className={`p-2 rounded-lg transition ${
                        item.isRead
                          ? 'text-slate-400 hover:text-blue-600 bg-slate-100 dark:bg-slate-800'
                          : 'text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/50'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      title="Delete notification"
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="text-[10px] text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(item.timestamp).toLocaleString()}</span>
                    <span>· {item.category}</span>
                  </div>
                  {(item.linkTab || item.linkRoomId) && onOpenLink && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!item.isRead) onMarkRead(item.id, true);
                        onOpenLink(item);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold transition"
                    >
                      Open
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
