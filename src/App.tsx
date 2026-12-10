import { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowDown, X } from 'lucide-react';
import { TopBar, type NavSection } from './components/TopBar';
import { BriefComposer } from './components/BriefComposer';
import { MediumSelector } from './components/MediumSelector';
import { CampaignBoard } from './components/CampaignBoard';
import { ShotLightbox, type LightboxTarget } from './components/ShotLightbox';
import { SavedCampaigns } from './components/SavedCampaigns';
import { CAMPAIGN_MEDIUMS } from './data/mediums';
import { SAMPLE_CAMPAIGN } from './data/sampleCampaign';
import {
  analyzeUploadedAnchor,
  generateMediumShot,
  generateProductAnchor,
} from './services/brandApi';
import type {
  BrandBrief,
  CampaignRecord,
  GeneratedShot,
  MediumId,
  ProductIdentitySpec,
} from './types/brand';
import {
  deleteCampaignRecord,
  imageUrlToBase64,
  loadSavedCampaigns,
  saveCampaignRecord,
} from './utils/storage';

const DEFAULT_MEDIUMS: MediumId[] = CAMPAIGN_MEDIUMS.filter(
  (m) => m.defaultSelected,
).map((m) => m.id);

function createEmptyBrief(): BrandBrief {
  return {
    brandName: 'ATELIER KOVA',
    productName: 'Monolith 04',
    tagline: 'Architectural Light, Untethered.',
    description:
      'A cordless minimalist table lamp with a heavy cylindrical matte obsidian anodized aluminum base, a precision brushed silver collar ring engraved with MONOLITH 04, and a seamless hand-frosted translucent alabaster glass dome casting a warm gallery glow.',
    mood: 'architectural',
    modelTier: 'standard',
  };
}

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('studio');
  const [brief, setBrief] = useState<BrandBrief>(createEmptyBrief);
  const [selectedMediums, setSelectedMediums] = useState<MediumId[]>(DEFAULT_MEDIUMS);
  const [uploadedAnchorUrl, setUploadedAnchorUrl] = useState<string | null>(null);

  const [activeCampaign, setActiveCampaign] = useState<CampaignRecord>(SAMPLE_CAMPAIGN);
  const [savedCampaigns, setSavedCampaigns] = useState<CampaignRecord[]>([]);

  const [isGeneratingAnchor, setIsGeneratingAnchor] = useState(false);
  const [generatingMediums, setGeneratingMediums] = useState<Record<string, boolean>>({});
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [lightboxTarget, setLightboxTarget] = useState<LightboxTarget | null>(null);

  const activeCampaignRef = useRef<CampaignRecord>(activeCampaign);
  activeCampaignRef.current = activeCampaign;

  useEffect(() => {
    loadSavedCampaigns().then((items) => {
      setSavedCampaigns(items);
    });
  }, []);

  const persistCampaign = (next: CampaignRecord) => {
    setActiveCampaign(next);
    activeCampaignRef.current = next;
    if (!next.isSample) {
      saveCampaignRecord(next);
      setSavedCampaigns((prev) => {
        const filtered = prev.filter((c) => c.id !== next.id);
        return [next, ...filtered];
      });
    }
  };

  const scrollToId = (id: NavSection) => {
    setActiveNav(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleNewCampaign = () => {
    setBrief({
      brandName: '',
      productName: '',
      tagline: '',
      description: '',
      mood: 'architectural',
      modelTier: brief.modelTier,
    });
    setUploadedAnchorUrl(null);
    setSelectedMediums(['billboard', 'newspaper', 'social_post', 'magazine_spread']);
    setBannerError(null);
    scrollToId('studio');
    window.setTimeout(() => {
      document.getElementById('brand-name-input')?.focus();
    }, 220);
  };

  const handleToggleMedium = (id: MediumId) => {
    setSelectedMediums((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      if (!activeCampaign.isSample) {
        persistCampaign({
          ...activeCampaign,
          selectedMediums: next,
          updatedAt: Date.now(),
        });
      } else {
        setActiveCampaign((curr) => ({ ...curr, selectedMediums: next }));
      }
      return next;
    });
  };

  const handleSelectPresetSet = (ids: MediumId[]) => {
    setSelectedMediums(ids);
    setActiveCampaign((curr) => ({ ...curr, selectedMediums: ids }));
  };

  const runMediumBatch = async (
    campaignBase: CampaignRecord,
    mediumIds: MediumId[],
    noteByMedium?: Partial<Record<MediumId, string>>,
  ) => {
    if (!campaignBase.anchorImageUrl || mediumIds.length === 0) return;

    let encodedAnchor: { base64: string; mimeType: string };
    try {
      encodedAnchor = await imageUrlToBase64(campaignBase.anchorImageUrl);
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : 'Unable to prepare reference anchor image.',
      );
      return;
    }

    // Mark queued mediums as generating immediately
    setGeneratingMediums((prev) => {
      const copy = { ...prev };
      mediumIds.forEach((id) => {
        copy[id] = true;
      });
      return copy;
    });

    const initialShots: Record<string, GeneratedShot> = { ...campaignBase.shots };
    mediumIds.forEach((id) => {
      initialShots[id] = {
        id: initialShots[id]?.id || `shot-${id}-${Date.now()}`,
        mediumId: id,
        status: 'generating',
        imageUrl: initialShots[id]?.imageUrl,
        customNote: noteByMedium?.[id] ?? initialShots[id]?.customNote,
      };
    });

    const workingCampaign: CampaignRecord = {
      ...campaignBase,
      isSample: false,
      id: campaignBase.isSample ? `campaign-${Date.now()}` : campaignBase.id,
      shots: initialShots,
      updatedAt: Date.now(),
    };
    persistCampaign(workingCampaign);

    // Run in controlled batches of 2 so Nano-Banana stays fast and avoids bursts
    const concurrency = 2;
    let index = 0;

    const worker = async () => {
      while (index < mediumIds.length) {
        const currentMediumId = mediumIds[index++];
        const customNote = noteByMedium?.[currentMediumId];

        try {
          const res = await generateMediumShot({
            anchorImageBase64: encodedAnchor.base64,
            anchorMimeType: encodedAnchor.mimeType,
            brief: workingCampaign.brief,
            identitySpec: workingCampaign.identitySpec,
            mediumId: currentMediumId,
            customNote,
          });

          const latest = activeCampaignRef.current;
          const updated: CampaignRecord = {
            ...latest,
            isSample: false,
            updatedAt: Date.now(),
            shots: {
              ...latest.shots,
              [currentMediumId]: {
                id: latest.shots[currentMediumId]?.id || `shot-${currentMediumId}-${Date.now()}`,
                mediumId: currentMediumId,
                status: 'ready',
                imageUrl: res.imageDataUrl,
                modelUsed: res.modelUsed,
                customNote,
                generatedAt: Date.now(),
              },
            },
          };
          persistCampaign(updated);
        } catch (err) {
          const message =
            err instanceof Error ? err.message : 'Failed to render medium shot.';
          const latest = activeCampaignRef.current;
          const updated: CampaignRecord = {
            ...latest,
            isSample: false,
            updatedAt: Date.now(),
            shots: {
              ...latest.shots,
              [currentMediumId]: {
                id: latest.shots[currentMediumId]?.id || `shot-${currentMediumId}-${Date.now()}`,
                mediumId: currentMediumId,
                status: 'error',
                error: message,
                customNote,
              },
            },
          };
          persistCampaign(updated);
          setBannerError(message);
        } finally {
          setGeneratingMediums((prev) => ({ ...prev, [currentMediumId]: false }));
        }
      }
    };

    await Promise.all(
      Array.from({ length: Math.min(concurrency, mediumIds.length) }, () => worker()),
    );
  };

  const establishAnchor = async (currentBrief: BrandBrief): Promise<CampaignRecord | null> => {
    setBannerError(null);
    setIsGeneratingAnchor(true);

    const normalizedBrief: BrandBrief = {
      ...currentBrief,
      brandName: currentBrief.brandName.trim() || 'STUDIO',
      productName: currentBrief.productName.trim() || 'Signature Object',
      tagline: currentBrief.tagline.trim(),
      description: currentBrief.description.trim(),
    };

    try {
      if (uploadedAnchorUrl) {
        const { base64, mimeType } = await imageUrlToBase64(uploadedAnchorUrl);
        let identitySpec: ProductIdentitySpec;
        try {
          const analyzed = await analyzeUploadedAnchor({
            imageBase64: base64,
            mimeType,
            brief: normalizedBrief,
          });
          identitySpec = analyzed.identitySpec;
        } catch {
          identitySpec = {
            canonicalSummary: `${normalizedBrief.productName} by ${normalizedBrief.brandName}: ${normalizedBrief.description || 'Uploaded studio product reference.'}`,
            materialsAndFinish: 'Match uploaded product photograph materials identically.',
            silhouetteAndForm: 'Preserve exact uploaded silhouette and geometry.',
            labelAndMarkings: `${normalizedBrief.brandName} · ${normalizedBrief.productName}`,
            paletteHexes: ['#141416', '#E5E5E0', '#1D4ED8'],
            headlineSuggestion: normalizedBrief.productName.toUpperCase(),
            subheadSuggestion: normalizedBrief.tagline || normalizedBrief.brandName,
          };
        }

        const nextCampaign: CampaignRecord = {
          id: `campaign-${Date.now()}`,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          brief: normalizedBrief,
          anchorImageUrl: uploadedAnchorUrl,
          anchorSource: 'uploaded',
          identitySpec,
          selectedMediums: [...selectedMediums],
          shots: {},
          isSample: false,
        };
        persistCampaign(nextCampaign);
        return nextCampaign;
      }

      const anchorRes = await generateProductAnchor(normalizedBrief);
      const nextCampaign: CampaignRecord = {
        id: `campaign-${Date.now()}`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        brief: normalizedBrief,
        anchorImageUrl: anchorRes.imageDataUrl,
        anchorSource: 'generated',
        anchorModelUsed: anchorRes.modelUsed,
        identitySpec: anchorRes.identitySpec,
        selectedMediums: [...selectedMediums],
        shots: {},
        isSample: false,
      };
      persistCampaign(nextCampaign);
      return nextCampaign;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not generate the Master Studio Anchor.';
      setBannerError(msg);
      return null;
    } finally {
      setIsGeneratingAnchor(false);
    }
  };

  const handleGenerateAnchorOnly = async () => {
    scrollToId('board');
    await establishAnchor(brief);
  };

  const handleGenerateFullCampaign = async () => {
    if (selectedMediums.length === 0) {
      setBannerError('Select at least one campaign medium before generating.');
      return;
    }
    scrollToId('board');
    const anchored = await establishAnchor(brief);
    if (!anchored) return;
    await runMediumBatch(anchored, selectedMediums);
  };

  const handleRegenerateAnchor = async () => {
    setBannerError(null);
    setIsGeneratingAnchor(true);
    try {
      const anchorRes = await generateProductAnchor(activeCampaign.brief);
      const updated: CampaignRecord = {
        ...activeCampaign,
        id: activeCampaign.isSample ? `campaign-${Date.now()}` : activeCampaign.id,
        isSample: false,
        anchorImageUrl: anchorRes.imageDataUrl,
        anchorSource: 'generated',
        anchorModelUsed: anchorRes.modelUsed,
        identitySpec: anchorRes.identitySpec,
        updatedAt: Date.now(),
      };
      persistCampaign(updated);
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : 'Could not re-shoot the studio anchor.',
      );
    } finally {
      setIsGeneratingAnchor(false);
    }
  };

  const handleGenerateSingleMedium = async (mediumId: MediumId, customNote?: string) => {
    setBannerError(null);
    const base = activeCampaignRef.current;
    await runMediumBatch(
      base,
      [mediumId],
      customNote !== undefined ? { [mediumId]: customNote } : undefined,
    );
  };

  const handleGenerateAllMissing = async () => {
    setBannerError(null);
    const base = activeCampaignRef.current;
    const missing = base.selectedMediums.filter((id) => {
      const s = base.shots[id];
      return !s || s.status === 'idle' || s.status === 'error';
    });
    if (missing.length === 0) return;
    await runMediumBatch(base, missing);
  };

  const handleSelectSavedCampaign = (campaign: CampaignRecord) => {
    setActiveCampaign(campaign);
    activeCampaignRef.current = campaign;
    setBrief(campaign.brief);
    setSelectedMediums(campaign.selectedMediums);
    setUploadedAnchorUrl(
      campaign.anchorSource === 'uploaded' ? campaign.anchorImageUrl : null,
    );
    setBannerError(null);
    scrollToId('board');
  };

  const handleDeleteSavedCampaign = async (id: string) => {
    await deleteCampaignRecord(id);
    setSavedCampaigns((prev) => prev.filter((c) => c.id !== id));
    if (activeCampaign.id === id) {
      setActiveCampaign(SAMPLE_CAMPAIGN);
      activeCampaignRef.current = SAMPLE_CAMPAIGN;
    }
  };

  const handleLoadSample = () => {
    setActiveCampaign(SAMPLE_CAMPAIGN);
    activeCampaignRef.current = SAMPLE_CAMPAIGN;
    setBrief(SAMPLE_CAMPAIGN.brief);
    setSelectedMediums(SAMPLE_CAMPAIGN.selectedMediums);
    setUploadedAnchorUrl(null);
    setBannerError(null);
    scrollToId('board');
  };

  const isBusy =
    isGeneratingAnchor || Object.values(generatingMediums).some(Boolean);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F6] text-[#111113]">
      <TopBar
        activeSection={activeNav}
        savedCount={savedCampaigns.length}
        onNavigate={scrollToId}
        onNewCampaign={handleNewCampaign}
      />

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-6 sm:px-8 pt-10 sm:pt-14 pb-20 space-y-12 sm:space-y-16">
        {/* Editorial Split Hero */}
        <section className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between py-2">
              <div className="space-y-5">
                <p className="text-xs font-medium text-[#5C5C63]">
                  Nano-Banana Visual Campaign Studio · People-Free by Design
                </p>
                <h1 className="font-display text-4xl sm:text-[46px] xl:text-[52px] font-semibold tracking-tight text-[#111113] leading-[1.06] text-balance">
                  One product, every medium, zero drift.
                </h1>
                <p className="text-[15px] sm:text-base leading-relaxed text-[#4A4A52] max-w-[52ch]">
                  Describe your product once to lock its canonical studio form, then roll it out across highway billboards, broadsheet newspapers, social posts, and flagship windows—without a single person in frame.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-8">
                <button
                  type="button"
                  onClick={() => scrollToId('studio')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#111113] hover:bg-[#27272A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Start Product Brief
                  <ArrowDown className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToId('board')}
                  className="text-sm font-medium text-[#1D4ED8] hover:text-[#1E40AF] underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Inspect example board
                </button>
              </div>
            </div>

            {/* Right Visual Proof Triptych (Monolith 04 Consistent Showcase) */}
            <div className="lg:col-span-7 grid grid-cols-12 gap-3.5 min-h-[340px]">
              <button
                type="button"
                onClick={() => {
                  handleLoadSample();
                  setLightboxTarget({ type: 'medium', mediumId: 'billboard' });
                }}
                className="col-span-12 sm:col-span-7 relative rounded-2xl overflow-hidden border border-[#E2E2DE] bg-[#EAEAE6] group cursor-zoom-in text-left"
              >
                <img
                  src={SAMPLE_CAMPAIGN.shots.billboard.imageUrl}
                  alt="Monolith 04 lamp featured on a twilight urban highway billboard with empty avenue"
                  referrerPolicy="no-referrer"
                  className="w-full h-full min-h-[220px] object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4">
                  <span className="text-xs font-medium text-white">
                    Highway Billboard · 16:9
                  </span>
                </div>
              </button>

              <div className="col-span-12 sm:col-span-5 grid grid-cols-2 sm:grid-cols-1 gap-3.5">
                <button
                  type="button"
                  onClick={() => {
                    handleLoadSample();
                    setLightboxTarget({ type: 'medium', mediumId: 'newspaper' });
                  }}
                  className="relative rounded-2xl overflow-hidden border border-[#E2E2DE] bg-[#EAEAE6] group cursor-zoom-in text-left min-h-[160px]"
                >
                  <img
                    src={SAMPLE_CAMPAIGN.shots.newspaper.imageUrl}
                    alt="Monolith 04 lamp halftone print advertisement in a folded broadsheet newspaper"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-3.5">
                    <span className="text-xs font-medium text-white">
                      Broadsheet Print · 3:4
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleLoadSample();
                    setLightboxTarget({ type: 'medium', mediumId: 'social_post' });
                  }}
                  className="relative rounded-2xl overflow-hidden border border-[#E2E2DE] bg-[#EAEAE6] group cursor-zoom-in text-left min-h-[160px]"
                >
                  <img
                    src={SAMPLE_CAMPAIGN.shots.social_post.imageUrl}
                    alt="Monolith 04 lamp minimalist square social media campaign photograph"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-3.5">
                    <span className="text-xs font-medium text-white">
                      Social Feed · 1:1
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Full-width 3-Column Workflow Strip below the Hero Split */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-[#E2E2DE]">
            <div>
              <p className="text-xs font-semibold text-[#111113]">
                01. Canonical Studio Anchor
              </p>
              <p className="text-xs leading-relaxed text-[#5C5C63] mt-1">
                Every campaign starts by locking your exact product silhouette, finishes, and markings on a clean studio plinth—or from your uploaded product photo.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#111113]">
                02. Multimodal Nano-Banana Lock
              </p>
              <p className="text-xs leading-relaxed text-[#5C5C63] mt-1">
                Your locked anchor image is passed directly into Nano-Banana for every billboard, newspaper, magazine, and social shot to keep object geometry consistent.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#111113]">
                03. Strictly People-Free Framing
              </p>
              <p className="text-xs leading-relaxed text-[#5C5C63] mt-1">
                Every placement is staged in quiet, uninhabited architectural environments—zero pedestrians, hands, faces, or silhouettes anywhere in frame.
              </p>
            </div>
          </div>
        </section>

        {/* Actionable Error Banner */}
        {bannerError && (
          <div
            role="alert"
            className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-5 py-4 flex items-start justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="text-sm text-[#7F1D1D] leading-relaxed">
                <span className="font-semibold">Generation notice:</span> {bannerError}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              aria-label="Dismiss error message"
              className="text-[#991B1B] hover:text-[#7F1D1D] p-1 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Step 1 & 2: Studio Brief + Medium Selector */}
        <div className="space-y-8">
          <BriefComposer
            brief={brief}
            selectedMediumCount={selectedMediums.length}
            uploadedAnchorUrl={uploadedAnchorUrl}
            isBusy={isBusy}
            onChangeBrief={setBrief}
            onUploadAnchor={setUploadedAnchorUrl}
            onGenerateFullCampaign={handleGenerateFullCampaign}
            onGenerateAnchorOnly={handleGenerateAnchorOnly}
          />

          <MediumSelector
            selectedMediums={selectedMediums}
            disabled={isBusy}
            onToggleMedium={handleToggleMedium}
            onSelectPresetSet={handleSelectPresetSet}
          />
        </div>

        {/* Step 3: Live Campaign Board */}
        <CampaignBoard
          campaign={activeCampaign}
          isGeneratingAnchor={isGeneratingAnchor}
          generatingMediums={generatingMediums}
          onRegenerateAnchor={handleRegenerateAnchor}
          onGenerateSingleMedium={handleGenerateSingleMedium}
          onGenerateAllMissing={handleGenerateAllMissing}
          onOpenLightbox={setLightboxTarget}
        />

        {/* Step 4: Saved Campaigns Archive */}
        <SavedCampaigns
          campaigns={savedCampaigns}
          activeCampaignId={activeCampaign.id}
          onSelectCampaign={handleSelectSavedCampaign}
          onDeleteCampaign={handleDeleteSavedCampaign}
          onLoadSample={handleLoadSample}
        />
      </main>

      <footer className="border-t border-[#E2E2DE] bg-[#F8F8F6]">
        <div className="max-w-[1400px] mx-auto px-6 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#66666E]">
          <span>Brand Builder · Consistent Multi-Medium Product Campaigns</span>
          <span>Powered by Nano-Banana · People-Free Framing Enforced</span>
        </div>
      </footer>

      {/* Fullscreen Lightbox & Individual Shot Refiner */}
      <ShotLightbox
        campaign={activeCampaign}
        target={lightboxTarget}
        isGenerating={
          lightboxTarget?.type === 'anchor'
            ? isGeneratingAnchor
            : lightboxTarget?.type === 'medium'
              ? Boolean(generatingMediums[lightboxTarget.mediumId])
              : false
        }
        onClose={() => setLightboxTarget(null)}
        onSelectTarget={setLightboxTarget}
        onRefineMedium={(mediumId, note) => handleGenerateSingleMedium(mediumId, note)}
        onRegenerateAnchor={handleRegenerateAnchor}
      />
    </div>
  );
}
