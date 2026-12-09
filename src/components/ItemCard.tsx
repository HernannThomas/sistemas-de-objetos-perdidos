import React from 'react';
import { Package } from 'lucide-react';
import { CustodyItem } from '../types/custody';
import { StatusBadge } from './StatusBadge';

interface ItemCardProps {
  item: CustodyItem;
  isSelected: boolean;
  onSelect: () => void;
}

export const ItemCard: React.FC<ItemCardProps> = ({ item, isSelected, onSelect }) => {
  const mainPhoto = item.evidencePhotos?.[0]?.url;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group w-full text-left flex gap-3.5 rounded-xl border p-3 transition-all cursor-pointer ${
        isSelected
          ? 'border-slate-950 bg-white ring-1 ring-slate-950 shadow-xs'
          : 'border-slate-200 bg-white hover:border-slate-400'
      }`}
    >
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100 border border-slate-200">
        {mainPhoto ? (
          <img
            src={mainPhoto}
            alt={item.title}
            className="h-full w-full object-cover transition group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-400">
            <Package className="h-5 w-5" />
          </div>
        )}

        <span className="absolute bottom-1 right-1 rounded-md bg-slate-950/90 px-1.5 py-0.5 font-mono text-[9px] font-medium text-white">
          {item.location?.lockerNumber || 'S/L'}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 truncate">
              {item.brand}
            </span>
            <span className="font-mono text-[10px] text-slate-400 shrink-0">
              {item.trackingCode}
            </span>
          </div>

          <h3 className="line-clamp-1 text-sm font-semibold text-slate-900 mt-0.5">
            {item.title}
          </h3>
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-2">
          <StatusBadge status={item.status} size="sm" />
          <span className="text-[11px] text-slate-400 truncate">{item.color}</span>
        </div>
      </div>
    </button>
  );
};
