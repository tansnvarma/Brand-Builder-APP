import React from 'react';
import { Trash2, ArrowUpRight } from 'lucide-react';
import { ART_MOODS } from '../data/mediums';
import type { CampaignRecord } from '../types/brand';

interface SavedCampaignsProps {
  campaigns: CampaignRecord[];
  activeCampaignId: string;
  onSelectCampaign: (campaign: CampaignRecord) => void;
  onDeleteCampaign: (id: string) => void;
  onLoadSample: () => void;
}

export const SavedCampaigns: React.FC<SavedCampaignsProps> = ({
  campaigns,
  activeCampaignId,
  onSelectCampaign,
  onDeleteCampaign,
  onLoadSample,
}) => {
  return (
    <section
      id="saved"
      aria-labelledby="saved-heading"
      className="pt-4 border-t border-[#E2E2DE]"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-[#5C5C63] mb-1.5">
            04. Campaign Archive
          </p>
          <h2
            id="saved-heading"
            className="font-display text-2xl font-semibold tracking-tight text-[#111113]"
          >
            Saved brand campaigns
          </h2>
        </div>

        <button
          type="button"
          onClick={onLoadSample}
          className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          View Monolith 04 reference showcase
        </button>
      </div>

      {campaigns.length === 0 ? (
        <div className="bg-white border border-[#E2E2DE] rounded-2xl p-8 text-center">
          <p className="text-sm font-medium text-[#111113]">
            Your generated campaigns will be archived here automatically
          </p>
          <p className="text-xs text-[#66666E] mt-1.5 max-w-md mx-auto leading-relaxed">
            Describe any product in the Studio above and generate a campaign on Nano-Banana. Every finished anchor and medium placement is stored locally in your browser so you can revisit and refine it anytime.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {campaigns.map((item) => {
            const isActive = item.id === activeCampaignId;
            const moodLabel =
              ART_MOODS.find((m) => m.id === item.brief.mood)?.label || 'Architectural';
            const shotUrls = Object.values(item.shots)
              .filter((s) => s.status === 'ready' && s.imageUrl)
              .map((s) => s.imageUrl!)
              .slice(0, 2);
            const totalReady = Object.values(item.shots).filter(
              (s) => s.status === 'ready' && s.imageUrl,
            ).length;

            return (
              <div
                key={item.id}
                className={`bg-white border rounded-2xl overflow-hidden transition-colors flex flex-col ${
                  isActive ? 'border-[#1D4ED8]' : 'border-[#E2E2DE] hover:border-[#BDBDB5]'
                }`}
              >
                <div className="grid grid-cols-3 gap-px bg-[#E2E2DE] h-36">
                  <div className="col-span-1 bg-[#EFEFEC] overflow-hidden">
                    {item.anchorImageUrl && (
                      <img
                        src={item.anchorImageUrl}
                        alt={`${item.brief.productName} anchor`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="col-span-2 grid grid-cols-2 gap-px bg-[#E2E2DE]">
                    {[0, 1].map((idx) => (
                      <div key={idx} className="bg-[#F4F4F1] overflow-hidden">
                        {shotUrls[idx] ? (
                          <img
                            src={shotUrls[idx]}
                            alt={`${item.brief.productName} campaign preview ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-[#EFEFEC]" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#111113] truncate">
                      {item.brief.productName || 'Untitled Product'}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-[#5C5C63] mt-0.5 truncate">
                      <span>{item.brief.brandName || 'Studio'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{moodLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{totalReady} shots</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectCampaign(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#111113] bg-[#F4F4F1] hover:bg-[#E7E7E2] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isActive ? 'Viewing' : 'Open'}
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCampaign(item.id)}
                      aria-label={`Delete ${item.brief.productName} campaign`}
                      className="w-8 h-8 rounded-md text-[#6E6E75] hover:text-[#B91C1C] hover:bg-[#FEE2E2]/50 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
