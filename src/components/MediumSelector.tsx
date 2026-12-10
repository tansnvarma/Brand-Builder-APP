import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { CAMPAIGN_MEDIUMS } from '../data/mediums';
import type { AspectRatioValue, MediumId } from '../types/brand';

interface MediumSelectorProps {
  selectedMediums: MediumId[];
  disabled?: boolean;
  onToggleMedium: (id: MediumId) => void;
  onSelectPresetSet: (ids: MediumId[]) => void;
}

const CATEGORIES = ['All', 'Out of Home', 'Print', 'Digital', 'Retail'] as const;

const RatioGlyph: React.FC<{ ratio: AspectRatioValue; active: boolean }> = ({ ratio, active }) => {
  const dims: Record<AspectRatioValue, { w: number; h: number }> = {
    '16:9': { w: 26, h: 15 },
    '4:3': { w: 22, h: 17 },
    '1:1': { w: 18, h: 18 },
    '3:4': { w: 15, h: 20 },
    '9:16': { w: 12, h: 21 },
  };
  const { w, h } = dims[ratio];

  return (
    <div
      className="w-8 h-7 flex items-center justify-center shrink-0"
      aria-hidden="true"
    >
      <div
        style={{ width: `${w}px`, height: `${h}px` }}
        className={`rounded-[3px] border transition-colors ${
          active
            ? 'border-[#1D4ED8] bg-[#1D4ED8]/10'
            : 'border-[#B8B8B0] bg-[#FAF9F7]'
        }`}
      />
    </div>
  );
};

export const MediumSelector: React.FC<MediumSelectorProps> = ({
  selectedMediums,
  disabled,
  onToggleMedium,
  onSelectPresetSet,
}) => {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');

  const visibleMediums =
    category === 'All'
      ? CAMPAIGN_MEDIUMS
      : CAMPAIGN_MEDIUMS.filter((m) => m.category === category);

  return (
    <section
      id="mediums"
      aria-labelledby="mediums-heading"
      className="bg-white border border-[#E2E2DE] rounded-2xl p-6 sm:p-8"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#ECECE8]">
        <div>
          <p className="text-xs font-medium text-[#5C5C63] mb-1.5">
            02. Campaign Placements
          </p>
          <h2
            id="mediums-heading"
            className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#111113] leading-tight"
          >
            Select where the product appears
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F4F4F1] rounded-lg overflow-x-auto">
            {CATEGORIES.map((cat) => {
              const isActive = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#111113] shadow-xs'
                      : 'text-[#5C5C63] hover:text-[#111113]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onSelectPresetSet(
                selectedMediums.length === CAMPAIGN_MEDIUMS.length
                  ? ['billboard', 'newspaper', 'social_post']
                  : CAMPAIGN_MEDIUMS.map((m) => m.id),
              )
            }
            className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
          >
            {selectedMediums.length === CAMPAIGN_MEDIUMS.length
              ? 'Core 3 only'
              : 'Select all 8'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-6">
        {visibleMediums.map((medium) => {
          const isSelected = selectedMediums.includes(medium.id);
          return (
            <button
              key={medium.id}
              type="button"
              disabled={disabled}
              onClick={() => onToggleMedium(medium.id)}
              aria-pressed={isSelected}
              className={`group text-left p-4 rounded-xl border transition-all duration-150 flex flex-col justify-between gap-3 cursor-pointer disabled:opacity-60 ${
                isSelected
                  ? 'border-[#1D4ED8] bg-[#F5F8FF]'
                  : 'border-[#E5E5E0] bg-white hover:border-[#BDBDB5]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <RatioGlyph ratio={medium.aspectRatio} active={isSelected} />
                <span
                  className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                    isSelected
                      ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                      : 'border-[#CFCFC9] bg-white text-transparent'
                  }`}
                >
                  <Check className="w-3 h-3" strokeWidth={2.5} aria-hidden="true" />
                </span>
              </div>

              <div>
                <div className="text-sm font-semibold text-[#111113] leading-snug">
                  {medium.name}
                </div>
                <div className="text-[11px] font-mono text-[#5C5C63] mt-1 tabular-nums">
                  {medium.dimensionsLabel}
                </div>
                <p className="text-xs text-[#66666E] mt-2 leading-relaxed line-clamp-2">
                  {medium.summary}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
