import React, { useEffect, useState } from 'react';
import {
  X,
  Download,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { MEDIUM_BY_ID } from '../data/mediums';
import type { CampaignRecord, MediumId } from '../types/brand';
import { downloadImageUrl } from '../utils/storage';

export type LightboxTarget =
  | { type: 'anchor' }
  | { type: 'medium'; mediumId: MediumId };

interface ShotLightboxProps {
  campaign: CampaignRecord;
  target: LightboxTarget | null;
  isGenerating: boolean;
  onClose: () => void;
  onSelectTarget: (target: LightboxTarget) => void;
  onRefineMedium: (mediumId: MediumId, note: string) => void;
  onRegenerateAnchor: () => void;
}

export const ShotLightbox: React.FC<ShotLightboxProps> = ({
  campaign,
  target,
  isGenerating,
  onClose,
  onSelectTarget,
  onRefineMedium,
  onRegenerateAnchor,
}) => {
  const [note, setNote] = useState('');

  // Ordered list of navigable items (anchor + all ready medium shots)
  const navItems: LightboxTarget[] = [];
  if (campaign.anchorImageUrl) {
    navItems.push({ type: 'anchor' });
  }
  const orderedIds = Array.from(
    new Set([
      ...campaign.selectedMediums,
      ...(Object.keys(campaign.shots) as MediumId[]),
    ]),
  );
  orderedIds.forEach((id) => {
    if (campaign.shots[id]?.status === 'ready' && campaign.shots[id]?.imageUrl) {
      navItems.push({ type: 'medium', mediumId: id });
    }
  });

  const currentIndex = target
    ? navItems.findIndex((item) =>
        item.type === 'anchor' && target.type === 'anchor'
          ? true
          : item.type === 'medium' &&
              target.type === 'medium' &&
              item.mediumId === target.mediumId,
      )
    : -1;

  useEffect(() => {
    if (!target) return;
    if (target.type === 'medium') {
      setNote(campaign.shots[target.mediumId]?.customNote || '');
    } else {
      setNote('');
    }
  }, [target, campaign.shots]);

  useEffect(() => {
    if (!target) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && navItems.length > 1 && currentIndex >= 0) {
        onSelectTarget(navItems[(currentIndex + 1) % navItems.length]);
      } else if (e.key === 'ArrowLeft' && navItems.length > 1 && currentIndex >= 0) {
        onSelectTarget(navItems[(currentIndex - 1 + navItems.length) % navItems.length]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [target, currentIndex, navItems, onClose, onSelectTarget]);

  if (!target) return null;

  const isAnchor = target.type === 'anchor';
  const medium = !isAnchor ? MEDIUM_BY_ID[target.mediumId] : null;
  const shot = !isAnchor ? campaign.shots[target.mediumId] : null;
  const imageUrl = isAnchor ? campaign.anchorImageUrl : shot?.imageUrl;
  const title = isAnchor ? 'Master Studio Product Anchor' : medium?.name || 'Campaign Shot';
  const ratio = isAnchor ? '1:1' : medium?.aspectRatio || '1:1';
  const modelUsed = isAnchor
    ? campaign.anchorModelUsed || 'gemini-3.1-flash-lite-image'
    : shot?.modelUsed || 'gemini-3.1-flash-lite-image';

  const slug = (campaign.brief.productName || 'product')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 bg-[#08080A]/95 backdrop-blur-md flex flex-col lg:flex-row"
    >
      {/* Close Button */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close fullscreen inspector"
        className="fixed top-4 right-4 z-50 w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
      >
        <X className="w-5 h-5" aria-hidden="true" />
      </button>

      {/* Main Image Stage */}
      <div className="relative flex-1 flex items-center justify-center p-6 sm:p-10 min-h-[45vh]">
        {navItems.length > 1 && currentIndex >= 0 && (
          <>
            <button
              type="button"
              onClick={() =>
                onSelectTarget(
                  navItems[(currentIndex - 1 + navItems.length) % navItems.length],
                )
              }
              aria-label="Previous shot"
              className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() =>
                onSelectTarget(navItems[(currentIndex + 1) % navItems.length])
              }
              aria-label="Next shot"
              className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </>
        )}

        {imageUrl ? (
          <img
            src={imageUrl}
            alt={title}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[82vh] object-contain rounded-xl shadow-2xl"
          />
        ) : (
          <div className="text-sm text-white/70">Rendering updated shot...</div>
        )}
      </div>

      {/* Right Art Direction Inspector Rail */}
      <aside className="w-full lg:w-[380px] bg-[#121215] border-t lg:border-t-0 lg:border-l border-white/10 p-6 sm:p-7 flex flex-col justify-between gap-6 overflow-y-auto text-white tracking-[0.01em]">
        <div className="space-y-6">
          <div className="pr-10">
            <p className="text-xs text-white/60">
              {campaign.brief.brandName || 'Brand Builder'} · {ratio}
            </p>
            <h3 className="font-display text-xl font-semibold text-white mt-1 leading-snug">
              {title}
            </h3>
            <p className="text-xs text-white/60 mt-2 font-mono">
              {modelUsed === 'gemini-nano-banana-3'
                ? 'Nano-Banana 3 (2K)'
                : 'Nano-Banana'}{' '}
              · Zero people enforced
            </p>
          </div>

          {!isAnchor && campaign.anchorImageUrl && (
            <div className="pt-5 border-t border-white/10">
              <p className="text-xs font-medium text-white/70 mb-2.5">
                Consistency Reference Anchor
              </p>
              <div className="flex items-center gap-3.5">
                <img
                  src={campaign.anchorImageUrl}
                  alt="Master studio anchor thumbnail"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-lg object-cover border border-white/15 shrink-0"
                />
                <p className="text-xs text-white/70 leading-relaxed">
                  This shot was anchored directly to your locked studio reference to preserve exact geometry, finish, and markings.
                </p>
              </div>
            </div>
          )}

          {!isAnchor && target.type === 'medium' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onRefineMedium(target.mediumId, note);
              }}
              className="pt-5 border-t border-white/10 space-y-3"
            >
              <label
                htmlFor="shot-refinement-note"
                className="block text-xs font-medium text-white/85"
              >
                Refine Art Direction for this Placement
              </label>
              <textarea
                id="shot-refinement-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                disabled={isGenerating}
                placeholder="e.g. Set on a rain-slicked dusk Tokyo boulevard, keep street completely empty, warmer sky tones..."
                className="w-full p-3 text-xs leading-relaxed bg-white/5 border border-white/15 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-[#60A5FA] resize-none"
              />
              <button
                type="submit"
                disabled={isGenerating}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#2563EB] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                {isGenerating ? 'Re-shooting on Nano-Banana...' : 'Re-shoot Placement'}
              </button>
            </form>
          ) : (
            campaign.anchorSource !== 'uploaded' && (
              <div className="pt-5 border-t border-white/10 space-y-3">
                <p className="text-xs text-white/70 leading-relaxed">
                  Re-shooting the Master Studio Anchor creates a fresh canonical product reference before generating new placements.
                </p>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={onRegenerateAnchor}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#2563EB] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  {isGenerating ? 'Re-shooting Anchor...' : 'Re-shoot Studio Anchor'}
                </button>
              </div>
            )
          )}
        </div>

        <div className="pt-5 border-t border-white/10 space-y-2.5">
          {imageUrl && (
            <button
              type="button"
              onClick={() =>
                downloadImageUrl(
                  imageUrl,
                  isAnchor ? `${slug}-studio-anchor.png` : `${slug}-${target.mediumId}.png`,
                )
              }
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#111113] bg-white hover:bg-[#EAEAE6] rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Download Image
            </button>
          )}
          <p className="text-[11px] text-white/45 text-center">
            Use arrow keys to compare shots · Press Esc to close
          </p>
        </div>
      </aside>
    </div>
  );
};
