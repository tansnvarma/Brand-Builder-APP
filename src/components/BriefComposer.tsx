import React, { useRef } from 'react';
import { Upload, X, RotateCcw, ArrowRight, Image as ImageIcon } from 'lucide-react';
import { ART_MOODS, STARTER_PRESETS } from '../data/mediums';
import type { ArtMoodId, BrandBrief, ModelTier } from '../types/brand';
import { fileToDataUrl } from '../utils/storage';

interface BriefComposerProps {
  brief: BrandBrief;
  selectedMediumCount: number;
  uploadedAnchorUrl: string | null;
  isBusy: boolean;
  onChangeBrief: (next: BrandBrief) => void;
  onUploadAnchor: (dataUrl: string | null) => void;
  onGenerateFullCampaign: () => void;
  onGenerateAnchorOnly: () => void;
}

export const BriefComposer: React.FC<BriefComposerProps> = ({
  brief,
  selectedMediumCount,
  uploadedAnchorUrl,
  isBusy,
  onChangeBrief,
  onUploadAnchor,
  onGenerateFullCampaign,
  onGenerateAnchorOnly,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleApplyPreset = (presetId: string) => {
    const preset = STARTER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onChangeBrief({
      ...brief,
      brandName: preset.brandName,
      productName: preset.productName,
      tagline: preset.tagline,
      description: preset.description,
      mood: preset.mood,
    });
  };

  const handleClear = () => {
    onChangeBrief({
      ...brief,
      brandName: '',
      productName: '',
      tagline: '',
      description: '',
    });
    onUploadAnchor(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      onUploadAnchor(dataUrl);
    } catch {
      // Ignore unreadable file
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const canGenerate =
    (brief.description.trim().length >= 8 || Boolean(uploadedAnchorUrl)) &&
    selectedMediumCount > 0 &&
    !isBusy;

  const canGenerateAnchor =
    brief.description.trim().length >= 8 && !uploadedAnchorUrl && !isBusy;

  return (
    <section
      id="studio"
      aria-labelledby="brief-heading"
      className="bg-white border border-[#E2E2DE] rounded-2xl p-6 sm:p-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#ECECE8]">
        <div>
          <p className="text-xs font-medium text-[#5C5C63] mb-1.5">
            01. Product Brief &amp; Consistency Lock
          </p>
          <h2
            id="brief-heading"
            className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#111113] leading-tight"
          >
            Define your product once
          </h2>
        </div>

        <button
          type="button"
          onClick={handleClear}
          disabled={isBusy}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5C63] hover:text-[#111113] transition-colors self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Clear fields
        </button>
      </div>

      {/* Curated Starter Presets */}
      <div className="pt-5 pb-6 border-b border-[#ECECE8]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-xs text-[#5C5C63] whitespace-nowrap">Starter briefs:</span>
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F4F4F1] rounded-lg">
            {STARTER_PRESETS.map((preset) => {
              const isSelected =
                brief.productName.trim().toLowerCase() === preset.productName.toLowerCase() &&
                brief.brandName.trim().toLowerCase() === preset.brandName.toLowerCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset.id)}
                  disabled={isBusy}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-white text-[#111113] shadow-xs'
                      : 'text-[#5C5C63] hover:text-[#111113]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Form Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-6">
        <div className="md:col-span-4">
          <label
            htmlFor="brand-name-input"
            className="block text-xs font-medium text-[#3A3A40] mb-1.5"
          >
            Brand Name
          </label>
          <input
            id="brand-name-input"
            type="text"
            value={brief.brandName}
            onChange={(e) => onChangeBrief({ ...brief, brandName: e.target.value })}
            placeholder="e.g. ATELIER KOVA"
            disabled={isBusy}
            className="w-full h-11 px-3.5 text-sm bg-[#FAF9F7] border border-[#DFDFDA] rounded-lg text-[#111113] placeholder:text-[#8E8E95] focus:outline-none focus:bg-white focus:border-[#1D4ED8] transition-colors"
          />
        </div>

        <div className="md:col-span-4">
          <label
            htmlFor="product-name-input"
            className="block text-xs font-medium text-[#3A3A40] mb-1.5"
          >
            Product Name
          </label>
          <input
            id="product-name-input"
            type="text"
            value={brief.productName}
            onChange={(e) => onChangeBrief({ ...brief, productName: e.target.value })}
            placeholder="e.g. Monolith 04"
            disabled={isBusy}
            className="w-full h-11 px-3.5 text-sm bg-[#FAF9F7] border border-[#DFDFDA] rounded-lg text-[#111113] placeholder:text-[#8E8E95] focus:outline-none focus:bg-white focus:border-[#1D4ED8] transition-colors"
          />
        </div>

        <div className="md:col-span-4">
          <label
            htmlFor="tagline-input"
            className="block text-xs font-medium text-[#3A3A40] mb-1.5"
          >
            Campaign Tagline <span className="text-[#8E8E95] font-normal">(optional)</span>
          </label>
          <input
            id="tagline-input"
            type="text"
            value={brief.tagline}
            onChange={(e) => onChangeBrief({ ...brief, tagline: e.target.value })}
            placeholder="e.g. Architectural Light, Untethered."
            disabled={isBusy}
            className="w-full h-11 px-3.5 text-sm bg-[#FAF9F7] border border-[#DFDFDA] rounded-lg text-[#111113] placeholder:text-[#8E8E95] focus:outline-none focus:bg-white focus:border-[#1D4ED8] transition-colors"
          />
        </div>

        <div className="md:col-span-8">
          <label
            htmlFor="product-description-input"
            className="block text-xs font-medium text-[#3A3A40] mb-1.5"
          >
            Physical Product Description
          </label>
          <textarea
            id="product-description-input"
            rows={4}
            value={brief.description}
            onChange={(e) => onChangeBrief({ ...brief, description: e.target.value })}
            placeholder="Describe exact silhouette, materials, colors, finishes, and printed or engraved markings so Nano-Banana keeps your product identical across every medium..."
            disabled={isBusy}
            className="w-full p-3.5 text-sm leading-relaxed bg-[#FAF9F7] border border-[#DFDFDA] rounded-lg text-[#111113] placeholder:text-[#8E8E95] focus:outline-none focus:bg-white focus:border-[#1D4ED8] transition-colors resize-y"
          />
        </div>

        {/* Optional Product Anchor Upload */}
        <div className="md:col-span-4 flex flex-col">
          <span className="block text-xs font-medium text-[#3A3A40] mb-1.5">
            Reference Photo <span className="text-[#8E8E95] font-normal">(optional)</span>
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          {uploadedAnchorUrl ? (
            <div className="relative flex-1 min-h-[112px] rounded-lg border border-[#DFDFDA] bg-[#F4F4F1] overflow-hidden group">
              <img
                src={uploadedAnchorUrl}
                alt="Uploaded product reference anchor"
                referrerPolicy="no-referrer"
                className="w-full h-full max-h-[132px] object-contain p-2"
              />
              <button
                type="button"
                onClick={() => onUploadAnchor(null)}
                disabled={isBusy}
                aria-label="Remove uploaded reference photo"
                className="absolute top-2 right-2 w-7 h-7 rounded-md bg-[#111113]/80 text-white flex items-center justify-center hover:bg-[#111113] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isBusy}
              className="flex-1 min-h-[112px] px-4 py-3 rounded-lg border border-dashed border-[#CFCFC9] bg-[#FAF9F7] hover:bg-[#F3F3EE] hover:border-[#9A9A92] transition-colors flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-4 h-4 text-[#5C5C63]" aria-hidden="true" />
              <span className="text-xs font-medium text-[#111113]">
                Upload existing product photo
              </span>
              <span className="text-[11px] text-[#6E6E75]">
                Or leave blank to shoot a studio anchor
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Art Direction Mood & Nano-Banana Engine */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 mt-6 border-t border-[#ECECE8]">
        <div className="lg:col-span-8">
          <span className="block text-xs font-medium text-[#3A3A40] mb-2">
            Art Direction Mood
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ART_MOODS.map((mood) => {
              const active = brief.mood === mood.id;
              return (
                <button
                  key={mood.id}
                  type="button"
                  onClick={() => onChangeBrief({ ...brief, mood: mood.id as ArtMoodId })}
                  disabled={isBusy}
                  className={`text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#111113] text-white border-[#111113]'
                      : 'bg-[#FAF9F7] text-[#111113] border-[#E2E2DE] hover:border-[#BDBDB7]'
                  }`}
                >
                  <div className="text-xs font-semibold whitespace-nowrap truncate">
                    {mood.label}
                  </div>
                  <div
                    className={`text-[11px] mt-0.5 line-clamp-2 leading-snug ${
                      active ? 'text-white/75' : 'text-[#6E6E75]'
                    }`}
                  >
                    {mood.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col justify-between">
          <div>
            <span className="block text-xs font-medium text-[#3A3A40] mb-2">
              Nano-Banana Model Tier
            </span>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F4F4F1] rounded-lg">
              {(
                [
                  { id: 'standard', label: 'Nano-Banana', detail: 'Fast · Standard' },
                  { id: 'high_res', label: 'Nano-Banana 3', detail: '2K Print Grade' },
                ] as Array<{ id: ModelTier; label: string; detail: string }>
              ).map((option) => {
                const active = brief.modelTier === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onChangeBrief({ ...brief, modelTier: option.id })}
                    disabled={isBusy}
                    className={`px-3 py-2 rounded-md text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-[#111113] shadow-xs'
                        : 'text-[#5C5C63] hover:text-[#111113]'
                    }`}
                  >
                    <div className="text-xs font-semibold whitespace-nowrap">{option.label}</div>
                    <div className="text-[11px] text-[#6E6E75] whitespace-nowrap">
                      {option.detail}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="pt-6 mt-6 border-t border-[#ECECE8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C5C63]">
          <span>Zero-people framing enforced</span>
          <span aria-hidden="true">·</span>
          <span>Multimodal anchor lock</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {selectedMediumCount} {selectedMediumCount === 1 ? 'medium' : 'mediums'} queued
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!uploadedAnchorUrl && (
            <button
              type="button"
              onClick={onGenerateAnchorOnly}
              disabled={!canGenerateAnchor}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#111113] bg-white border border-[#D4D4CE] hover:bg-[#F4F4F1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <ImageIcon className="w-4 h-4 text-[#5C5C63]" aria-hidden="true" />
              Shoot Anchor Only
            </button>
          )}
          <button
            type="button"
            onClick={onGenerateFullCampaign}
            disabled={!canGenerate}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.99] rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {isBusy
              ? 'Generating Campaign...'
              : `Generate ${selectedMediumCount} ${selectedMediumCount === 1 ? 'Shot' : 'Shots'}`}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
};
