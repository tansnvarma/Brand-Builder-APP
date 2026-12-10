import type {
  BrandBrief,
  MediumId,
  ProductIdentitySpec,
} from '../types/brand';

export interface AnchorResponse {
  imageDataUrl: string;
  mimeType: string;
  identitySpec: ProductIdentitySpec;
  modelUsed: string;
}

export interface MediumResponse {
  mediumId: MediumId;
  imageDataUrl: string;
  mimeType: string;
  modelUsed: string;
}

async function parseResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof data?.error === 'string' && data.error.trim()
        ? data.error
        : `Request failed with status ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
}

export async function generateProductAnchor(brief: BrandBrief): Promise<AnchorResponse> {
  const res = await fetch('/api/brand/anchor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(brief),
  });
  return parseResponse<AnchorResponse>(res);
}

export async function analyzeUploadedAnchor(params: {
  imageBase64: string;
  mimeType: string;
  brief: BrandBrief;
}): Promise<{ identitySpec: ProductIdentitySpec }> {
  const res = await fetch('/api/brand/analyze-upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64: params.imageBase64,
      mimeType: params.mimeType,
      brandName: params.brief.brandName,
      productName: params.brief.productName,
      tagline: params.brief.tagline,
      description: params.brief.description,
      mood: params.brief.mood,
    }),
  });
  return parseResponse<{ identitySpec: ProductIdentitySpec }>(res);
}

export async function generateMediumShot(params: {
  anchorImageBase64: string;
  anchorMimeType: string;
  brief: BrandBrief;
  identitySpec: ProductIdentitySpec;
  mediumId: MediumId;
  customNote?: string;
}): Promise<MediumResponse> {
  const res = await fetch('/api/brand/medium', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      anchorImageBase64: params.anchorImageBase64,
      anchorMimeType: params.anchorMimeType,
      brandName: params.brief.brandName,
      productName: params.brief.productName,
      tagline: params.brief.tagline,
      description: params.brief.description,
      mood: params.brief.mood,
      modelTier: params.brief.modelTier,
      identitySpec: params.identitySpec,
      mediumId: params.mediumId,
      customNote: params.customNote,
    }),
  });
  return parseResponse<MediumResponse>(res);
}
