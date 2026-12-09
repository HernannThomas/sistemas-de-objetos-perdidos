import React, { useState, useMemo } from 'react';
import { Search, MapPin, X, ArrowRight, ShieldCheck } from 'lucide-react';
import { CustodyItem, SessionUser, CitizenLostReport } from '../types/custody';
import { StatusBadge } from './StatusBadge';
import { sfx } from '../utils/audio';

interface LandingPageProps {
  items: CustodyItem[];
  reports: CitizenLostReport[];
  currentUser: SessionUser | null;
  onGoToLogin: (tab?: 'login' | 'register') => void;
  onEnterApp: () => void;
  onLogout: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  items,
  currentUser,
  onGoToLogin,
  onEnterApp,
  onLogout,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [previewItem, setPreviewItem] = useState<CustodyItem | null>(null);

  const activeInCustody = useMemo(
    () => items.filter((i) => i.status === 'EN_CUSTODIA' || i.status === 'ADVERTENCIA').length,
    [items]
  );

  const filteredPublicItems = useMemo(() => {
    return items.filter((item) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.color.toLowerCase().includes(q) ||
        item.location.lockerNumber.toLowerCase().includes(q);

      const matchesCat =
        selectedCategory === 'all' || item.category === selectedCategory;
      const isPubliclyVisible =
        item.status === 'EN_CUSTODIA' || item.status === 'ADVERTENCIA';

      return matchesSearch && matchesCat && isPubliclyVisible;
    });
  }, [items, searchQuery, selectedCategory]);

  const categories: { id: string; label: string }[] = [
    { id: 'all', label: 'Todos' },
    { id: 'electronics', label: 'Tecnología' },
    { id: 'wallets_ids', label: 'Documentos' },
    { id: 'luggage', label: 'Mochilas' },
    { id: 'keys', label: 'Llaves' },
    { id: 'jewelry', label: 'Accesorios' },
  ];

  const handleActionClick = (defaultTab: 'login' | 'register' = 'login') => {
    sfx.playClick();
    if (currentUser) {
      onEnterApp();
    } else {
      onGoToLogin(defaultTab);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Navegación principal limpia */}
      <header className="sticky top-0 z-30 w-full bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a
            href="#top"
            className="text-[17px] font-semibold tracking-tight text-slate-950 flex items-center gap-2 shrink-0"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-[#0700ff]" />
            <span>Custodia.Space</span>
          </a>

          {/* Buscador central limpio */}
          <div className="relative flex-1 max-w-md hidden sm:block">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar celular, billetera, marca, color..."
              aria-label="Buscar objeto perdido"
              className="w-full rounded-full bg-slate-100 border border-transparent pl-10 pr-4 py-2 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-slate-300 focus:outline-none transition"
            />
          </div>

          {/* Único apartado de acceso (Iniciar Sesión y Crea tu cuenta) */}
          {currentUser ? (
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => handleActionClick('login')}
                className="rounded-full bg-slate-950 text-white px-4 py-2 text-sm font-medium hover:bg-slate-800 transition cursor-pointer"
              >
                Mi Panel ({currentUser.name.split(' ')[0]})
              </button>
              <button
                type="button"
                onClick={() => {
                  sfx.playClick();
                  onLogout();
                }}
                className="rounded-full border border-slate-200 bg-white text-slate-700 px-4 py-2 text-sm hover:border-slate-900 transition cursor-pointer"
              >
                Salir
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handleActionClick('login')}
                className="text-sm font-medium text-slate-700 hover:text-slate-950 transition cursor-pointer px-2 py-1"
              >
                Iniciar Sesión
              </button>
              <button
                type="button"
                onClick={() => handleActionClick('register')}
                className="rounded-full bg-slate-950 text-white px-4 py-2 text-sm font-medium hover:bg-slate-800 transition cursor-pointer"
              >
                Crea tu cuenta
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Hero Principal Simple y Claro */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0700ff]" />
              <span>{activeInCustody} objetos esperando a su dueño</span>
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-slate-950 leading-[1.12]">
              Recupera lo que perdiste en el SENA.
            </h1>

            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              Consulta los objetos encontrados, reporta una pérdida y coordina la entrega de forma rápida y segura en recepción.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#catalogo"
                className="rounded-full bg-[#0700ff] hover:bg-blue-700 text-white px-6 py-3 text-sm font-medium transition inline-flex items-center gap-2"
              >
                <span>Ver Objetos Encontrados</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => handleActionClick('login')}
                className="rounded-full border border-slate-300 bg-white hover:border-slate-900 text-slate-800 px-6 py-3 text-sm font-medium transition cursor-pointer"
              >
                Reportar Objeto
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[16/10] shadow-xs">
              <img
                src="/hero-objetos-perdidos.jpg"
                alt="Recepción y Entrega de Objetos Perdidos"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-white/95 backdrop-blur-xs px-4 py-2.5 border border-slate-200/80 flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-800">
                  Horario de Atención: Lunes a Viernes · 7:00 a 18:00
                </span>
                <span className="font-mono font-semibold text-[#0700ff] shrink-0">
                  CIES Neiva
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Catálogo Limpio en Cuadrícula */}
      <main id="catalogo" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-950">
              Objetos en Custodia ({filteredPublicItems.length})
            </h2>
            <p className="text-sm text-slate-500">
              Haz clic en cualquier artículo para ver detalles o iniciar tu reclamo.
            </p>
          </div>

          {/* Buscador móvil */}
          <div className="relative sm:hidden">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar objeto..."
              aria-label="Buscar objeto"
              className="w-full rounded-full bg-white border border-slate-200 pl-10 pr-4 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          {/* Filtros de categoría */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-slate-950 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-400'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {filteredPublicItems.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 py-16 px-4 text-center">
            <p className="text-base font-medium text-slate-900">
              No encontramos objetos con esa búsqueda.
            </p>
            <p className="text-sm text-slate-500 mt-1">
              Inicia sesión para radicar un reporte de pérdida y recibir aviso si aparece.
            </p>
            <button
              type="button"
              onClick={() => handleActionClick('login')}
              className="mt-4 rounded-full bg-slate-950 text-white px-5 py-2 text-sm font-medium hover:bg-slate-800 transition cursor-pointer"
            >
              Radicar Reporte
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {filteredPublicItems.map((item) => {
              const mainPhotoUrl =
                item.evidencePhotos?.[0]?.url ||
                'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPreviewItem(item)}
                  className="group text-left rounded-2xl bg-white border border-slate-200 overflow-hidden hover:border-slate-400 hover:shadow-md transition flex flex-col cursor-pointer"
                >
                  <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                    <img
                      src={mainPhotoUrl}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      loading="lazy"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-white/95 text-slate-900 px-2.5 py-0.5 text-[11px] font-mono font-semibold shadow-2xs">
                      {item.location.lockerNumber}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        {item.brand}
                      </span>
                      <h3 className="text-sm font-semibold text-slate-900 line-clamp-2 mt-0.5">
                        {item.title}
                      </h3>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
                      <span className="flex items-center gap-1 truncate">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{item.finder?.surrenderLocation || 'Recepción'}</span>
                      </span>
                      <span className="text-[#0700ff] font-medium shrink-0 ml-2">Ver →</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal Simple de Vista Previa */}
      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full overflow-hidden border border-slate-200 shadow-2xl"
          >
            <div className="relative aspect-[4/3] bg-slate-100">
              <img
                src={
                  previewItem.evidencePhotos?.[0]?.url ||
                  'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80'
                }
                alt={previewItem.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Cerrar vista previa"
                className="absolute top-3 right-3 rounded-full bg-white/95 text-slate-900 h-8 w-8 flex items-center justify-center border border-slate-200 hover:bg-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="absolute bottom-3 left-3">
                <StatusBadge status={previewItem.status} />
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                  {previewItem.brand} · {previewItem.color}
                </p>
                <h3 className="text-lg font-semibold text-slate-950 mt-0.5">
                  {previewItem.title}
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {previewItem.distinctMarks}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between text-xs">
                <span className="text-slate-500">Casillero de Resguardo</span>
                <span className="font-mono font-semibold text-slate-900">
                  {previewItem.location.lockerNumber}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewItem(null);
                    handleActionClick('login');
                  }}
                  className="flex-1 py-2.5 px-5 bg-[#0700ff] hover:bg-blue-700 text-white text-sm font-medium rounded-full transition cursor-pointer"
                >
                  {currentUser ? 'Reclamar en Mi Portal' : 'Iniciar Sesión para Reclamar'}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="py-2.5 px-4 bg-white border border-slate-200 hover:border-slate-900 text-slate-700 text-sm rounded-full transition cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer Simple */}
      <footer className="bg-white border-t border-slate-200 py-6 px-4 sm:px-6 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-medium text-slate-800">Custodia.Space · SENA CIES Neiva</span>
          <span>ADSO Ficha 3413988 · Huila, Colombia</span>
        </div>
      </footer>
    </div>
  );
};
