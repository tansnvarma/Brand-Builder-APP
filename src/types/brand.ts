export type ArtMoodId =
  | 'architectural'
  | 'editorial'
  | 'monochrome'
  | 'nocturnal';

export type ModelTier = 'standard' | 'high_res';

export type MediumId =
  | 'billboard'
  | 'newspaper'
  | 'social_post'
  | 'magazine_spread'
  | 'transit_poster'
  | 'social_story'
  | 'window_display'
  | 'packaging_flatlay';

export type AspectRatioValue = '1:1' | '16:9' | '3:4' | '4:3' | '9:16';

export interface MediumDefinition {
  id: MediumId;
  name: string;
  shortName: string;
  category: 'Out of Home' | 'Print' | 'Digital' | 'Retail';
  aspectRatio: AspectRatioValue;
  dimensionsLabel: string;
  summary: string;
  defaultSelected: boolean;
  bentoSpan: 'wide' | 'tall' | 'square' | 'landscape';
}

export interface ProductIdentitySpec {
  canonicalSummary: string;
  materialsAndFinish: string;
  silhouetteAndForm: string;
  labelAndMarkings: string;
  paletteHexes: string[];
  headlineSuggestion: string;
  subheadSuggestion: string;
}

export interface GeneratedShot {
  id: string;
  mediumId: MediumId;
  status: 'idle' | 'generating' | 'ready' | 'error';
  imageUrl?: string;
  error?: string;
  customNote?: string;
  modelUsed?: string;
  generatedAt?: number;
}

export interface BrandBrief {
  brandName: string;
  productName: string;
  tagline: string;
  description: string;
  mood: ArtMoodId;
  modelTier: ModelTier;
}

export interface CampaignRecord {
  id: string;
  createdAt: number;
  updatedAt: number;
  brief: BrandBrief;
  anchorImageUrl: string;
  anchorSource: 'generated' | 'uploaded' | 'sample';
  anchorModelUsed?: string;
  identitySpec: ProductIdentitySpec;
  selectedMediums: MediumId[];
  shots: Record<string, GeneratedShot>;
  isSample?: boolean;
}
