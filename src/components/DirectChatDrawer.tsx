import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  MessageSquare,
  Send,
  X,
  ShieldCheck,
  Clock,
  Search,
  Sparkles,
  ChevronLeft,
  CheckCheck,
  Inbox,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DirectMessage, SessionUser, CustodyItem, CitizenLostReport } from '../types/custody';
import { sfx } from '../utils/audio';

interface DirectChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: SessionUser;
  messages: DirectMessage[];
  items: CustodyItem[];
  reports: CitizenLostReport[];
  activeThreadId: string | null;
  activeThreadTitle?: string;
  onSelectThread: (threadId: string, title: string) => void;
  onSendMessage: (threadId: string, threadTitle: string, text: string) => void;
}

export const DirectChatDrawer: React.FC<DirectChatDrawerProps> = ({
  isOpen,
  onClose,
  currentUser,
  messages,
  items,
  reports,
  activeThreadId,
  activeThreadTitle,
  onSelectThread,
  onSendMessage,
}) => {
  const [inputText, setInputText] = useState('');
  const [viewScope, setViewScope] = useState<'channel' | 'all'>('channel');
  const [threadSearch, setThreadSearch] = useState('');
  const [showMobileThreads, setShowMobileThreads] = useState(false);
  const [showQuickReplies, setShowQuickReplies] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Cerrar con tecla Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Construir lista de canales/hilos de conversación disponibles
  const threads = useMemo(() => {
    const map = new Map<
      string,
      {
        threadId: string;
        title: string;
        lastMessage?: DirectMessage;
        count: number;
      }
    >();

    messages.forEach((m) => {
      const existing = map.get(m.threadId);
      map.set(m.threadId, {
        threadId: m.threadId,
        title: m.threadTitle || existing?.title || m.threadId,
        lastMessage: m,
        count: (existing?.count || 0) + 1,
      });
    });

    if (activeThreadId && !map.has(activeThreadId)) {
      const foundItem = items.find(
        (i) => i.id === activeThreadId || i.trackingCode === activeThreadId
      );
      const foundReport = reports.find((r) => r.id === activeThreadId);
      const title =
        activeThreadTitle ||
        (foundItem
          ? `${foundItem.trackingCode} · ${foundItem.title}`
          : foundReport
          ? `${foundReport.id} · ${foundReport.title}`
          : `Canal Directo · ${activeThreadId}`);

      map.set(activeThreadId, {
        threadId: activeThreadId,
        title,
        count: 0,
      });
    }

    if (map.size === 0) {
      items.slice(0, 3).forEach((item) => {
        map.set(item.trackingCode, {
          threadId: item.trackingCode,
          title: `${item.trackingCode} · ${item.title}`,
          count: 0,
        });
      });
    }

    return Array.from(map.values());
  }, [messages, activeThreadId, activeThreadTitle, items, reports]);

  const filteredThreads = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        t.threadId.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        (t.lastMessage?.text.toLowerCase().includes(q) ?? false)
    );
  }, [threads, threadSearch]);

  const currentThreadId = activeThreadId || threads[0]?.threadId || 'SOP-2026-0142-A';
  const currentThreadObj = threads.find((t) => t.threadId === currentThreadId);
  const currentTitle =
    currentThreadObj?.title || activeThreadTitle || `Conversación · ${currentThreadId}`;

  // Mostrar mensajes del canal actual O absolutamente todos los mensajes enviados/recibidos
  const displayedMessages = useMemo(() => {
    const base =
      viewScope === 'all'
        ? messages
        : messages.filter((m) => m.threadId === currentThreadId);
    const q = threadSearch.trim().toLowerCase();
    if (viewScope === 'all' && q) {
      return base.filter(
        (m) =>
          m.text.toLowerCase().includes(q) ||
          m.senderName.toLowerCase().includes(q) ||
          m.threadId.toLowerCase().includes(q) ||
          m.threadTitle.toLowerCase().includes(q)
      );
    }
    return base;
  }, [messages, currentThreadId, viewScope, threadSearch]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [displayedMessages.length, isOpen, currentThreadId, viewScope]);

  const quickReplies =
    currentUser.role === 'user'
      ? [
          'Hola, este objeto me pertenece. ¿En qué horario puedo reclamarlo?',
          'Tengo factura y pruebas para la validación del 70%.',
          'Ya radiqué mi reporte, quedo atento a su respuesta.',
        ]
      : [
          'Tu objeto está resguardado en la Bóveda Central CIES.',
          'Acércate a Recepción (L-V 7:00 a 17:00) con tu documento original.',
          'Hemos verificado tu solicitud y habilitado tu validación.',
        ];

  const submitMessage = () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    sfx.playClick();
    onSendMessage(currentThreadId, currentTitle, trimmed);
    setInputText('');
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMessage();
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitMessage();
    }
  };

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-label="Mensajería directa con Custodia"
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs"
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl bg-white h-full flex flex-col shadow-2xl border-l border-slate-200 overflow-hidden"
          >
            {/* Cabecera moderna y limpia */}
            <div className="bg-slate-950 text-white px-5 py-3.5 flex items-center justify-between gap-3 shrink-0 border-b border-slate-800">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setShowMobileThreads((prev) => !prev)}
                  className="md:hidden rounded-full bg-white/10 hover:bg-white/20 p-2 text-white transition cursor-pointer"
                  aria-label="Mostrar lista de conversaciones"
                >
                  <ChevronLeft
                    className={`h-4 w-4 transition-transform ${showMobileThreads ? 'rotate-180' : ''}`}
                  />
                </button>

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0700ff] text-white shadow-sm">
                  <MessageSquare className="h-4 w-4" />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                      Chat Directo · Custodia SENA
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      En línea
                    </span>
                  </div>
                  <h3 className="text-[15px] font-semibold text-white truncate">
                    {viewScope === 'all'
                      ? `Todos los mensajes (${messages.length})`
                      : currentTitle}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {/* Selector rápido: Canal actual vs Todos los mensajes */}
                <div className="hidden sm:flex items-center rounded-full bg-white/10 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setViewScope('channel')}
                    className={`rounded-full px-3 py-1 font-medium transition cursor-pointer ${
                      viewScope === 'channel'
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Este canal ({messages.filter((m) => m.threadId === currentThreadId).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewScope('all')}
                    className={`rounded-full px-3 py-1 font-medium transition cursor-pointer ${
                      viewScope === 'all'
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Todos ({messages.length})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar chat"
                  className="rounded-full bg-white/10 hover:bg-white/20 p-2 text-slate-200 hover:text-white transition cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Cuerpo Flex fluido (garantiza scroll completo en todos los mensajes) */}
            <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden relative">
              {/* Columna Izquierda: Lista de Canales */}
              <aside
                className={`${
                  showMobileThreads ? 'flex' : 'hidden md:flex'
                } w-full md:w-72 lg:w-80 shrink-0 flex-col border-b md:border-b-0 md:border-r border-slate-200 bg-slate-50/80 min-h-0 max-h-[42vh] md:max-h-none`}
              >
                <div className="p-3 border-b border-slate-200 space-y-2 shrink-0 bg-white">
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={threadSearch}
                      onChange={(e) => setThreadSearch(e.target.value)}
                      placeholder="Buscar canal o mensaje..."
                      aria-label="Buscar canal o mensaje"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 focus:outline-none transition"
                    />
                  </div>

                  {/* Selector móvil */}
                  <div className="flex sm:hidden items-center gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setViewScope('channel');
                        setShowMobileThreads(false);
                      }}
                      className={`flex-1 rounded-lg py-1.5 font-medium transition cursor-pointer ${
                        viewScope === 'channel'
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Canal actual
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setViewScope('all');
                        setShowMobileThreads(false);
                      }}
                      className={`flex-1 rounded-lg py-1.5 font-medium transition cursor-pointer ${
                        viewScope === 'all'
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Todos ({messages.length})
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-slate-200/70">
                  {filteredThreads.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      No hay conversaciones que coincidan.
                    </div>
                  ) : (
                    filteredThreads.map((t) => {
                      const isSelected = viewScope === 'channel' && t.threadId === currentThreadId;
                      return (
                        <button
                          key={t.threadId}
                          type="button"
                          onClick={() => {
                            setViewScope('channel');
                            onSelectThread(t.threadId, t.title);
                            setShowMobileThreads(false);
                          }}
                          className={`w-full text-left p-3.5 transition cursor-pointer ${
                            isSelected
                              ? 'bg-white border-l-[3px] border-l-[#0700ff] shadow-2xs'
                              : 'hover:bg-white/80'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-mono text-[11px] font-semibold text-slate-900 truncate">
                              {t.threadId}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-mono font-medium shrink-0 ${
                                t.count > 0
                                  ? 'bg-[#0700ff]/10 text-[#0700ff]'
                                  : 'bg-slate-200/70 text-slate-600'
                              }`}
                            >
                              {t.count}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-slate-800 line-clamp-1">
                            {t.title}
                          </p>
                          {t.lastMessage ? (
                            <p className="text-[11px] text-slate-500 line-clamp-1 mt-1">
                              <span className="font-medium text-slate-700">
                                {t.lastMessage.senderName.split(' ')[0]}:
                              </span>{' '}
                              {t.lastMessage.text}
                            </p>
                          ) : (
                            <p className="text-[11px] text-slate-400 italic mt-1">
                              Sin mensajes aún
                            </p>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </aside>

              {/* Columna Derecha: Historial Completo de Mensajes */}
              <div className="flex-1 flex flex-col min-h-0 min-w-0 bg-white">
                {/* Barra informativa superior */}
                <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500 shrink-0">
                  <span className="flex items-center gap-1.5 truncate">
                    <Inbox className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    {viewScope === 'all'
                      ? `Mostrando el historial completo de ${displayedMessages.length} mensaje(s) en todos los canales`
                      : `Mostrando ${displayedMessages.length} mensaje(s) de este canal`}
                  </span>
                  {viewScope === 'channel' && messages.length > displayedMessages.length && (
                    <button
                      type="button"
                      onClick={() => setViewScope('all')}
                      className="text-[#0700ff] hover:underline font-medium shrink-0 cursor-pointer"
                    >
                      Ver todos ({messages.length})
                    </button>
                  )}
                </div>

                {/* Área de Mensajes con scroll garantizado */}
                <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-5 space-y-4 bg-gradient-to-b from-slate-50/40 to-white">
                  {displayedMessages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6">
                      <div className="h-12 w-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                        <MessageSquare className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-semibold text-slate-900">
                        Aún no hay mensajes en esta conversación
                      </p>
                      <p className="text-xs text-slate-500 max-w-sm mt-1 leading-relaxed">
                        Escribe un mensaje abajo o selecciona una respuesta rápida para iniciar la coordinación con el encargado de custodia.
                      </p>
                    </div>
                  ) : (
                    displayedMessages.map((msg) => {
                      const isMine =
                        msg.senderId === currentUser.id ||
                        msg.senderEmail.toLowerCase() === currentUser.email.toLowerCase();
                      const isStaff = msg.senderRole === 'employee' || msg.senderRole === 'admin';

                      return (
                        <div
                          key={msg.id}
                          className={`flex gap-2.5 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}
                        >
                          {/* Avatar con iniciales */}
                          <div
                            className={`h-8 w-8 rounded-full shrink-0 flex items-center justify-center text-[11px] font-bold shadow-2xs mt-5 ${
                              isMine
                                ? 'bg-slate-950 text-white'
                                : isStaff
                                ? 'bg-[#0700ff] text-white'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {getInitials(msg.senderName)}
                          </div>

                          <div
                            className={`flex flex-col max-w-[82%] sm:max-w-[75%] ${
                              isMine ? 'items-end' : 'items-start'
                            }`}
                          >
                            {/* Metadatos del mensaje */}
                            <div className="flex flex-wrap items-center gap-1.5 mb-1 px-1">
                              <span className="text-[11px] font-semibold text-slate-800 flex items-center gap-1">
                                {isStaff && <ShieldCheck className="h-3 w-3 text-[#0700ff]" />}
                                {isMine ? 'Tú' : msg.senderName}
                              </span>
                              <span className="rounded-full bg-slate-100 px-2 py-0.2 text-[9px] font-medium uppercase tracking-wider text-slate-600">
                                {msg.senderRole === 'user'
                                  ? 'Cliente'
                                  : msg.senderRole === 'admin'
                                  ? 'Admin'
                                  : 'Custodio'}
                              </span>
                              {viewScope === 'all' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setViewScope('channel');
                                    onSelectThread(msg.threadId, msg.threadTitle);
                                  }}
                                  className="rounded-full bg-[#0700ff]/10 text-[#0700ff] hover:bg-[#0700ff]/20 px-2 py-0.2 text-[9px] font-mono font-semibold transition cursor-pointer"
                                  title="Ir a este canal"
                                >
                                  {msg.threadId}
                                </button>
                              )}
                              <span className="font-mono text-[10px] text-slate-400 flex items-center gap-0.5">
                                <Clock className="h-2.5 w-2.5" />
                                {msg.timestamp}
                              </span>
                            </div>

                            {/* Burbuja de mensaje */}
                            <div
                              className={`rounded-2xl px-4 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap break-words shadow-2xs ${
                                isMine
                                  ? 'bg-slate-950 text-white rounded-tr-xs'
                                  : 'bg-slate-100 text-slate-900 border border-slate-200/80 rounded-tl-xs'
                              }`}
                            >
                              {msg.text}
                              {isMine && (
                                <span className="inline-flex items-center ml-2 align-bottom text-slate-400">
                                  <CheckCheck className="h-3 w-3" />
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Respuestas Rápidas colapsables y con wrap limpio */}
                <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-2 shrink-0">
                  <div className="flex items-center justify-between mb-1">
                    <button
                      type="button"
                      onClick={() => setShowQuickReplies((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      <Sparkles className="h-3 w-3 text-[#0700ff]" />
                      <span>Respuestas rápidas</span>
                    </button>
                    <span className="text-[10px] text-slate-400 hidden sm:inline">
                      Enter para enviar · Shift+Enter nueva línea
                    </span>
                  </div>
                  {showQuickReplies && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {quickReplies.map((reply, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            sfx.playClick();
                            onSendMessage(currentThreadId, currentTitle, reply);
                          }}
                          className="rounded-full bg-white border border-slate-200 hover:border-slate-900 hover:bg-slate-50 px-3 py-1 text-[11px] text-slate-700 transition cursor-pointer text-left"
                        >
                          {reply}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Caja de escritura fluida */}
                <form
                  onSubmit={handleFormSubmit}
                  className="p-3.5 border-t border-slate-200 bg-white flex items-end gap-2.5 shrink-0"
                >
                  <textarea
                    rows={1}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={handleTextareaKeyDown}
                    placeholder={`Escribir en ${currentThreadId}...`}
                    aria-label="Escribir mensaje"
                    className="flex-1 resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[13px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 focus:outline-none transition max-h-28"
                  />
                  <button
                    type="submit"
                    disabled={!inputText.trim()}
                    className="rounded-full bg-[#0700ff] hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white px-5 py-2.5 text-[13px] font-medium transition flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed shrink-0 shadow-xs"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Enviar</span>
                  </button>
                </form>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
