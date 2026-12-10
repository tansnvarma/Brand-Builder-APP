import React, { useState } from 'react';
import {
  Download,
  Maximize2,
  RefreshCw,
  AlertCircle,
  Play,
  Layers,
  ImageOff,
} from 'lucide-react';
import { ART_MOODS, MEDIUM_BY_ID } from '../data/mediums';
import type { CampaignRecord, GeneratedShot, MediumId } from '../types/brand';
import { downloadImageUrl } from '../utils/storage';

interface CampaignBoardProps {
  campaign: CampaignRecord;
  isGeneratingAnchor: boolean;
  generatingMediums: Record<string, boolean>;
  onRegenerateAnchor: () => void;
  onGenerateSingleMedium: (mediumId: MediumId, customNote?: string) => void;
  onGenerateAllMissing: () => void;
  onOpenLightbox: (target: { type: 'anchor' } | { type: 'medium'; mediumId: MediumId }) => void;
}

const ASPECT_CLASS: Record<string, string> = {
  '16:9': 'aspect-[16/9]',
  '4:3': 'aspect-[4/3]',
  '1:1': 'aspect-square',
  '3:4': 'aspect-[3/4]',
  '9:16': 'aspect-[9/16] max-h-[540px]',
};

const ResilientImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full min-h-[200px] bg-[#EFEFEC] flex flex-col items-center justify-center gap-2 p-6 text-center">
        <ImageOff className="w-5 h-5 text-[#7A7A82]" aria-hidden="true" />
        <span className="text-xs font-medium text-[#5C5C63]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const CampaignBoard: React.FC<CampaignBoardProps> = ({
  campaign,
  isGeneratingAnchor,
  generatingMediums,
  onRegenerateAnchor,
  onGenerateSingleMedium,
  onGenerateAllMissing,
  onOpenLightbox,
}) => {
  const moodObj = ART_MOODS.find((m) => m.id === campaign.brief.mood);

  // Combine selected mediums with any already-generated shots so nothing disappears when toggling
  const orderedMediumIds: MediumId[] = Array.from(
    new Set([
      ...campaign.selectedMediums,
      ...(Object.keys(campaign.shots) as MediumId[]),
    ]),
  ).filter((id) => Boolean(MEDIUM_BY_ID[id]));

  const readyShots = orderedMediumIds
    .map((id) => campaign.shots[id])
    .filter((s): s is GeneratedShot => Boolean(s && s.status === 'ready' && s.imageUrl));

  const missingOrFailedCount = campaign.selectedMediums.filter((id) => {
    const shot = campaign.shots[id];
    return !shot || shot.status === 'idle' || shot.status === 'error';
  }).length;

  const anyMediumGenerating = Object.values(generatingMediums).some(Boolean);

  const handleDownloadAll = () => {
    const slug = (campaign.brief.productName || 'brand-product')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    if (campaign.anchorImageUrl) {
      downloadImageUrl(campaign.anchorImageUrl, `${slug}-studio-anchor.png`);
    }
    readyShots.forEach((shot, index) => {
      if (!shot.imageUrl) return;
      window.setTimeout(() => {
        downloadImageUrl(shot.imageUrl!, `${slug}-${shot.mediumId}.png`);
      }, (index + 1) * 180);
    });
  };

  return (
    <section
      id="board"
      aria-labelledby="board-heading"
      className="space-y-8"
    >
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#5C5C63] mb-1.5">
            03. Campaign Board
            {campaign.isSample ? ' · Reference Showcase' : ''}
          </p>
          <h2
            id="board-heading"
            className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#111113] leading-tight"
          >
            {campaign.brief.brandName || 'Untitled Brand'} —{' '}
            <span className="font-serif italic font-medium">
              {campaign.brief.productName || 'Product Campaign'}
            </span>
          </h2>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C5C63] mt-2">
            <span>{moodObj?.label || 'Architectural'} direction</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {readyShots.length} of {orderedMediumIds.length} shots ready
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {campaign.brief.modelTier === 'high_res'
                ? 'Nano-Banana 3 (2K)'
                : 'Nano-Banana'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Zero people enforced</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {missingOrFailedCount > 0 && campaign.anchorImageUrl && (
            <button
              type="button"
              disabled={isGeneratingAnchor || anyMediumGenerating}
              onClick={onGenerateAllMissing}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              {anyMediumGenerating
                ? 'Rendering Shots...'
                : `Render ${missingOrFailedCount} Pending ${missingOrFailedCount === 1 ? 'Shot' : 'Shots'}`}
            </button>
          )}

          {readyShots.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadAll}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#111113] bg-white border border-[#D4D4CE] hover:bg-[#F4F4F1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#5C5C63]" aria-hidden="true" />
              Export All ({readyShots.length + 1})
            </button>
          )}
        </div>
      </div>

      {/* Master Studio Anchor Panel */}
      <div className="bg-white border border-[#E2E2DE] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-4 bg-[#EFEFEC] relative min-h-[280px] flex items-center justify-center border-b lg:border-b-0 lg:border-r border-[#E2E2DE]">
          {isGeneratingAnchor ? (
            <div className="w-full h-full min-h-[300px] relative overflow-hidden shimmer-bar bg-[#EAEAE6] flex flex-col items-center justify-center p-6 text-center">
              <Layers className="w-5 h-5 text-[#5C5C63] mb-2" aria-hidden="true" />
              <p className="text-sm font-medium text-[#111113]">
                Shooting Master Studio Anchor
              </p>
              <p className="text-xs text-[#66666E] mt-1">
                Locking silhouette and materials on Nano-Banana...
              </p>
            </div>
          ) : campaign.anchorImageUrl ? (
            <div className="relative w-full h-full group">
              <button
                type="button"
                onClick={() => onOpenLightbox({ type: 'anchor' })}
                className="block w-full h-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1D4ED8]"
                aria-label="Inspect Master Studio Anchor in fullscreen"
              >
                <ResilientImage
                  src={campaign.anchorImageUrl}
                  alt={`${campaign.brief.productName} master studio anchor`}
                  className="w-full h-full aspect-square lg:aspect-auto lg:h-full object-cover"
                />
              </button>
              <div className="absolute bottom-3 right-3 flex items-center gap-1.5 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                <button
                  type="button"
                  onClick={() => onOpenLightbox({ type: 'anchor' })}
                  aria-label="Expand anchor image"
                  className="w-9 h-9 rounded-lg bg-[#111113]/85 text-white flex items-center justify-center hover:bg-[#111113] transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadImageUrl(
                      campaign.anchorImageUrl,
                      `${(campaign.brief.productName || 'product').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-anchor.png`,
                    )
                  }
                  aria-label="Download anchor image"
                  className="w-9 h-9 rounded-lg bg-[#111113]/85 text-white flex items-center justify-center hover:bg-[#111113] transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-[#111113]">No studio anchor yet</p>
              <p className="text-xs text-[#66666E] mt-1">
                Generate a Master Studio Anchor from your brief to lock product consistency.
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#ECECE8]">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C5C63]">
                <span className="font-semibold text-[#111113]">Master Product Anchor</span>
                <span aria-hidden="true">·</span>
                <span>
                  {campaign.anchorSource === 'uploaded'
                    ? 'Uploaded reference photo'
                    : campaign.anchorSource === 'sample'
                      ? 'Reference showcase'
                      : 'Generated studio hero'}
                </span>
                <span aria-hidden="true">·</span>
                <span>Passed to every medium shot</span>
              </div>

              {campaign.anchorSource !== 'uploaded' && (
                <button
                  type="button"
                  disabled={isGeneratingAnchor || anyMediumGenerating}
                  onClick={onRegenerateAnchor}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Re-shoot anchor
                </button>
              )}
            </div>

            <p className="text-sm sm:text-[15px] leading-relaxed text-[#222226] mt-4">
              {campaign.identitySpec.canonicalSummary}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mt-5 pt-5 border-t border-[#ECECE8]">
              <div>
                <div className="text-xs font-medium text-[#5C5C63]">Materials &amp; Finish</div>
                <p className="text-xs leading-relaxed text-[#111113] mt-1">
                  {campaign.identitySpec.materialsAndFinish}
                </p>
              </div>
              <div>
                <div className="text-xs font-medium text-[#5C5C63]">Silhouette Lock</div>
                <p className="text-xs leading-relaxed text-[#111113] mt-1">
                  {campaign.identitySpec.silhouetteAndForm}
                </p>
              </div>
              <div>
                <div className="text-xs font-medium text-[#5C5C63]">Markings &amp; Copy</div>
                <p className="text-xs leading-relaxed text-[#111113] mt-1">
                  {campaign.identitySpec.labelAndMarkings}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#ECECE8]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-xs text-[#5C5C63]">Locked palette:</span>
              <div className="flex items-center gap-3">
                {campaign.identitySpec.paletteHexes.map((hex, idx) => (
                  <div key={`${hex}-${idx}`} className="flex items-center gap-1.5">
                    <span
                      className="w-4 h-4 rounded-[4px] border border-black/15 shrink-0"
                      style={{ backgroundColor: hex }}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-mono text-[#3A3A40] tabular-nums">
                      {hex}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {campaign.brief.tagline && (
              <div className="text-xs text-[#5C5C63]">
                Headline:{' '}
                <span className="font-serif italic text-[#111113] text-sm">
                  &ldquo;{campaign.brief.tagline}&rdquo;
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Media-First Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 items-start">
        {orderedMediumIds.map((mediumId) => {
          const medium = MEDIUM_BY_ID[mediumId];
          const shot = campaign.shots[mediumId];
          const isLoading = Boolean(generatingMediums[mediumId]) || shot?.status === 'generating';
          const isReady = shot?.status === 'ready' && Boolean(shot.imageUrl);
          const isError = shot?.status === 'error';

          const colSpanClass =
            medium.bentoSpan === 'wide'
              ? 'md:col-span-2 lg:col-span-8'
              : medium.bentoSpan === 'landscape'
                ? 'lg:col-span-6'
                : medium.bentoSpan === 'tall'
                  ? 'lg:col-span-4'
                  : 'lg:col-span-6';

          const aspectClass = ASPECT_CLASS[medium.aspectRatio] || 'aspect-square';

          return (
            <article
              key={mediumId}
              className={`${colSpanClass} bg-white border border-[#E2E2DE] rounded-2xl overflow-hidden flex flex-col`}
            >
              <div className={`relative w-full ${aspectClass} bg-[#EFEFEC] overflow-hidden group`}>
                {isLoading ? (
                  <div className="absolute inset-0 shimmer-bar bg-[#EAEAE6] flex flex-col items-center justify-center p-6 text-center">
                    <p className="text-sm font-medium text-[#111113]">
                      Rendering {medium.shortName}
                    </p>
                    <p className="text-xs text-[#66666E] mt-1 max-w-xs">
                      Transferring locked product anchor onto Nano-Banana ({medium.aspectRatio})...
                    </p>
                  </div>
                ) : isReady && shot?.imageUrl ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenLightbox({ type: 'medium', mediumId })}
                      className="block w-full h-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1D4ED8]"
                      aria-label={`Inspect ${medium.name} in fullscreen`}
                    >
                      <ResilientImage
                        src={shot.imageUrl}
                        alt={`${campaign.brief.productName} — ${medium.name}`}
                        className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.015]"
                      />
                    </button>
                    <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => onOpenLightbox({ type: 'medium', mediumId })}
                        aria-label={`Inspect ${medium.name}`}
                        className="w-9 h-9 rounded-lg bg-[#111113]/85 text-white flex items-center justify-center hover:bg-[#111113] transition-colors cursor-pointer"
                      >
                        <Maximize2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadImageUrl(
                            shot.imageUrl!,
                            `${(campaign.brief.productName || 'product').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${mediumId}.png`,
                          )
                        }
                        aria-label={`Download ${medium.name}`}
                        className="w-9 h-9 rounded-lg bg-[#111113]/85 text-white flex items-center justify-center hover:bg-[#111113] transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </>
                ) : isError ? (
                  <div className="absolute inset-0 bg-[#FAF7F7] flex flex-col items-center justify-center p-6 text-center gap-3">
                    <AlertCircle className="w-5 h-5 text-[#B91C1C]" aria-hidden="true" />
                    <div className="max-w-sm">
                      <p className="text-sm font-medium text-[#111113]">
                        Could not render {medium.shortName}
                      </p>
                      <p className="text-xs text-[#66666E] mt-1 leading-relaxed">
                        {shot?.error || 'Generation interrupted.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isGeneratingAnchor}
                      onClick={() => onGenerateSingleMedium(mediumId, shot?.customNote)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#111113] hover:bg-[#27272A] rounded-lg transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      Retry shot
                    </button>
                  </div>
                ) : (
                  <div className="absolute inset-0 bg-[#F4F4F1] flex flex-col items-center justify-center p-6 text-center gap-3">
                    <div className="max-w-xs">
                      <p className="text-sm font-medium text-[#111113]">{medium.name}</p>
                      <p className="text-xs text-[#66666E] mt-1 leading-relaxed">
                        {medium.summary}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!campaign.anchorImageUrl || isGeneratingAnchor}
                      onClick={() => onGenerateSingleMedium(mediumId)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111113] bg-white border border-[#D4D4CE] hover:bg-[#EFEFEC] rounded-lg transition-colors cursor-pointer disabled:opacity-45"
                    >
                      <Play className="w-3 h-3" aria-hidden="true" />
                      Render on Nano-Banana
                    </button>
                  </div>
                )}
              </div>

              {/* Clean Unboxed Footer Metadata + Actions */}
              <div className="px-5 py-4 flex items-center justify-between gap-4 border-t border-[#ECECE8]">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[#111113] truncate">
                    {medium.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5C5C63] mt-0.5">
                    <span>{medium.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{medium.aspectRatio}</span>
                    {shot?.customNote && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate max-w-[180px]" title={shot.customNote}>
                          Refined
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isReady && (
                    <button
                      type="button"
                      onClick={() => onOpenLightbox({ type: 'medium', mediumId })}
                      className="px-3 py-1.5 text-xs font-medium text-[#111113] bg-[#F4F4F1] hover:bg-[#E8E8E3] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Refine
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isLoading || isGeneratingAnchor || !campaign.anchorImageUrl}
                    onClick={() => onGenerateSingleMedium(mediumId, shot?.customNote)}
                    aria-label={`Regenerate ${medium.name}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#5C5C63] hover:text-[#111113] border border-[#E2E2DE] hover:border-[#BDBDB5] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    {isReady ? 'Re-shoot' : 'Shoot'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
