import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import { ART_MOODS, MEDIUM_BY_ID } from './src/data/mediums.ts';
import type {
  ArtMoodId,
  MediumId,
  ModelTier,
  ProductIdentitySpec,
} from './src/types/brand.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new ApiRouteError(
      500,
      'Gemini API key is not configured on the server. Add your API key in Settings > Secrets to generate images.',
      'MISSING_API_KEY',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

class ApiRouteError extends Error {
  status: number;
  code: string;

  constructor(status: number, message: string, code: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function getNanoBananaModel(tier: ModelTier | undefined): string {
  return tier === 'high_res'
    ? 'gemini-nano-banana-3'
    : 'gemini-3.1-flash-lite-image';
}

const ZERO_PEOPLE_DIRECTIVE =
  'CRITICAL NEGATIVE CONSTRAINT — STRICTLY ZERO PEOPLE: There must be NO people, NO humans, NO pedestrians, NO crowds, NO faces, NO hands, NO fingers, NO arms, NO silhouettes, NO mannequins, NO portraits, and NO human figures anywhere in the frame—not in the foreground, not in the background, not in reflections, not in passing cars, and not inside any printed advertisement or billboard. The entire scene must be completely uninhabited, architectural, and still.';

function getMoodCue(mood: ArtMoodId | undefined): string {
  const found = ART_MOODS.find((m) => m.id === mood);
  return found ? found.promptCue : ART_MOODS[0].promptCue;
}

function parseGeminiError(err: unknown): ApiRouteError {
  if (err instanceof ApiRouteError) return err;
  const rawMessage = err instanceof Error ? err.message : String(err);
  const statusFromErr =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : undefined;

  if (
    statusFromErr === 429 ||
    rawMessage.includes('RESOURCE_EXHAUSTED') ||
    rawMessage.includes('429')
  ) {
    return new ApiRouteError(
      429,
      'Nano-Banana image generation reached quota limits on the current key. Select a billing-enabled API key in Settings > Secrets to unlock higher image quota.',
      'RESOURCE_EXHAUSTED',
    );
  }
  if (
    statusFromErr === 403 ||
    statusFromErr === 401 ||
    rawMessage.includes('PERMISSION_DENIED') ||
    rawMessage.includes('API_KEY_INVALID')
  ) {
    return new ApiRouteError(
      403,
      'The Gemini API key could not access the Nano-Banana model. Check or update your API key in Settings > Secrets.',
      'PERMISSION_DENIED',
    );
  }
  if (statusFromErr === 404 || rawMessage.includes('NOT_FOUND')) {
    return new ApiRouteError(
      404,
      `The requested model was not found (${rawMessage}).`,
      'NOT_FOUND',
    );
  }
  return new ApiRouteError(
    500,
    rawMessage || 'Image generation failed unexpectedly. Please try again.',
    'GENERATION_FAILED',
  );
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable =
        msg.includes('500') ||
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('fetch failed') ||
        msg.includes('ECONNRESET');
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 900 * (attempt + 1)));
    }
  }
  throw lastError;
}

function extractImagePart(response: {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        thought?: boolean;
        text?: string;
        inlineData?: { data?: string; mimeType?: string };
      }>;
    };
  }>;
}): { base64: string; mimeType: string } {
  const parts = response.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    if (part.thought) continue;
    if (part.inlineData?.data) {
      return {
        base64: part.inlineData.data,
        mimeType: part.inlineData.mimeType || 'image/png',
      };
    }
  }
  const textFallback = parts
    .filter((p) => !p.thought && p.text)
    .map((p) => p.text)
    .join(' ')
    .trim();
  throw new ApiRouteError(
    502,
    textFallback
      ? `Nano-Banana returned text instead of an image: ${textFallback}`
      : 'Nano-Banana did not return an image for this prompt. Try refining the product description.',
    'NO_IMAGE_RETURNED',
  );
}

async function buildIdentitySpec(
  ai: GoogleGenAI,
  input: {
    brandName: string;
    productName: string;
    tagline: string;
    description: string;
    mood: ArtMoodId;
  },
): Promise<ProductIdentitySpec> {
  const fallback: ProductIdentitySpec = {
    canonicalSummary: `${input.productName} by ${input.brandName}: ${input.description}`,
    materialsAndFinish: 'Signature industrial materials and tactile matte/satin finishes matching the brief.',
    silhouetteAndForm: 'Clean, recognizable physical proportions locked identically across all shots.',
    labelAndMarkings: `${input.brandName} · ${input.productName}`,
    paletteHexes: ['#141416', '#E5E5E0', '#1D4ED8'],
    headlineSuggestion: input.productName.toUpperCase(),
    subheadSuggestion: input.tagline || `Designed by ${input.brandName}`,
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Create a strict visual consistency specification for a physical commercial product so an image model renders the exact same object identically across studio, billboard, newspaper, social, and retail shots.

Brand Name: ${input.brandName}
Product Name: ${input.productName}
Tagline: ${input.tagline || '(none provided)'}
Art Direction Mood: ${input.mood}
Product Description: ${input.description}

Return concrete, invariant visual details (exact shape, proportions, materials, finishes, label text, and 3 primary hex colors). Never include people or human body parts in any description.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            canonicalSummary: {
              type: Type.STRING,
              description: '2-sentence precise visual description of the physical product alone.',
            },
            materialsAndFinish: {
              type: Type.STRING,
              description: 'Exact surfaces, finishes, glass/metal/ceramic/fabric textures.',
            },
            silhouetteAndForm: {
              type: Type.STRING,
              description: 'Exact geometric proportions, contours, and structural details.',
            },
            labelAndMarkings: {
              type: Type.STRING,
              description: 'Exact engraving, printed typography, or minimal logo placement.',
            },
            paletteHexes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Exactly 3 hex color codes representing the product and campaign palette.',
            },
            headlineSuggestion: {
              type: Type.STRING,
              description: 'Short 2-4 word display headline for billboard and print ads.',
            },
            subheadSuggestion: {
              type: Type.STRING,
              description: 'Short 4-7 word subheadline for print ads.',
            },
          },
          required: [
            'canonicalSummary',
            'materialsAndFinish',
            'silhouetteAndForm',
            'labelAndMarkings',
            'paletteHexes',
            'headlineSuggestion',
            'subheadSuggestion',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<ProductIdentitySpec>;
    return {
      canonicalSummary: parsed.canonicalSummary || fallback.canonicalSummary,
      materialsAndFinish: parsed.materialsAndFinish || fallback.materialsAndFinish,
      silhouetteAndForm: parsed.silhouetteAndForm || fallback.silhouetteAndForm,
      labelAndMarkings: parsed.labelAndMarkings || fallback.labelAndMarkings,
      paletteHexes:
        Array.isArray(parsed.paletteHexes) && parsed.paletteHexes.length >= 2
          ? parsed.paletteHexes.slice(0, 4)
          : fallback.paletteHexes,
      headlineSuggestion: parsed.headlineSuggestion || fallback.headlineSuggestion,
      subheadSuggestion: parsed.subheadSuggestion || fallback.subheadSuggestion,
    };
  } catch {
    return fallback;
  }
}

function buildMediumPrompt(params: {
  mediumId: MediumId;
  brandName: string;
  productName: string;
  tagline: string;
  description: string;
  mood: ArtMoodId;
  identitySpec: ProductIdentitySpec;
  customNote?: string;
}): string {
  const { mediumId, brandName, productName, tagline, identitySpec, mood, customNote } = params;
  const moodCue = getMoodCue(mood);
  const displayHeadline = (productName || identitySpec.headlineSuggestion).trim();
  const displaySubhead = (tagline || identitySpec.subheadSuggestion || brandName).trim();

  const consistencyLock = `PRODUCT CONSISTENCY LOCK (MANDATORY): The attached reference image shows the exact canonical product "${productName}" by "${brandName}". You MUST preserve this exact physical product identically—same silhouette, exact proportions, exact materials (${identitySpec.materialsAndFinish}), exact colors, exact collar/cap/details, and exact markings (${identitySpec.labelAndMarkings}). Do NOT redesign, mutate, or substitute the object.`;

  const sceneByMedium: Record<MediumId, string> = {
    billboard: `MEDIUM: Monumental outdoor architectural steel highway/urban billboard photograph (wide 16:9 shot).
SCENE: A crisp, illuminated large-format commercial steel billboard elevated beside a quiet, completely empty modern architectural avenue at blue-hour dusk with minimalist concrete buildings and glowing warm streetlights.
AD DESIGN ON THE BILLBOARD: The billboard canvas displays a museum-grade, uncluttered luxury campaign layout featuring the EXACT product from the reference image photographed sharply on one side, paired with crisp modern editorial typography reading "${displayHeadline.toUpperCase()}" and smaller clean subtext "${displaySubhead}" and "${brandName.toUpperCase()}".
PHOTOGRAPHY: Wide 35mm architectural photography, atmospheric twilight sky, calm empty roadway with zero vehicles containing visible drivers and zero pedestrians.`,

    newspaper: `MEDIUM: Broadsheet Newspaper Full-Page Print Advertisement photographed in real editorial context (3:4 vertical).
SCENE: Overhead angled documentary photograph of an open folded daily broadsheet newspaper resting flat on a sunlit pale travertine cafe table next to a single empty ceramic espresso cup. Completely empty quiet morning room with soft window light casting architectural diagonal shadows.
AD DESIGN ON THE NEWSPAPER PAGE: The right full page of the newspaper showcases an authentic high-contrast monochrome/halftone newsprint print advertisement for the EXACT product from the reference image—reproducing its exact silhouette and details rendered in crisp halftone ink grain on uncoated newsprint paper, with classic editorial serif headline "${displayHeadline.toUpperCase()}", crisp subhead "${displaySubhead}", and subtle brand credit "${brandName.toUpperCase()}". Adjacent newsprint columns appear authentically typeset on the left page.`,

    social_post: `MEDIUM: High-Design Square Social Media Campaign Post (1:1).
SCENE: Sculptural still-life commercial photograph crafted specifically for a flagship brand social feed. The EXACT product from the reference image stands prominently as the hero subject resting on geometric honed stone architectural plinths with subtle tonal material props echoing the palette (${identitySpec.paletteHexes.join(', ')}).
LIGHTING & COMPOSITION: Crisp directional sunlight casting long clean geometric shadows across a smooth textured architectural backdrop, razor-sharp commercial product photography, balanced negative space, no cluttered stickers or UI chrome.`,

    magazine_spread: `MEDIUM: Luxury Design Magazine Double-Page Editorial Spread (4:3 horizontal).
SCENE: Flat-lay studio photograph of an open heavy-stock art & design monograph magazine resting on raw pale linen and brushed stone.
SPREAD LAYOUT: The right page presents a full-bleed high-gloss studio photograph of the EXACT product from the reference image in dramatic sculptural lighting; the left page features refined Swiss editorial typography with generous white margins, a clean serif headline "${displayHeadline}", short crisp editorial caption columns, and subtle "${brandName.toUpperCase()}" brand mark. Authentic paper crease at the central spine.`,

    transit_poster: `MEDIUM: Street-Level Illuminated Transit Shelter Poster Lightbox (3:4 vertical).
SCENE: Architectural street photography at quiet early dawn on a completely deserted European/Tokyo minimalist boulevard with subtle rain-dampened stone pavement reflecting the soft glow of a glass-and-black-steel backlit city poster vitrine.
POSTER DESIGN: Inside the glass vitrine, a striking vertical poster features the EXACT product from the reference image scaled heroically with razor-sharp studio clarity, clean headline "${displayHeadline.toUpperCase()}", and minimal "${brandName.toUpperCase()}" wordmark at the bottom edge. Completely empty street and empty transit bench.`,

    social_story: `MEDIUM: Vertical Full-Bleed Mobile Story / Digital Poster Campaign (9:16).
SCENE: Dramatic tall architectural still-life studio composition built for vertical 9:16 framing. The EXACT product from the reference image sits centered on an elevated monolith stone pedestal framed by tall sunlit fluted concrete arches and sculptural shadow lines. Subtle clean editorial title "${displayHeadline.toUpperCase()}" near the top margin and "${brandName.toUpperCase()}" at the lower edge with generous breathing room.`,

    window_display: `MEDIUM: Flagship Architectural Boutique Window Display (16:9 wide).
SCENE: Twilight exterior architectural photograph of a minimalist limestone-and-glass luxury flagship storefront along a completely deserted sidewalk. Through the floor-to-ceiling low-iron glass window, theatrical warm museum spotlights illuminate the EXACT product from the reference image displayed heroically on sculpted gallery plinths inside an austere architectural vitrine, with subtle architectural lettering "${brandName.toUpperCase()}" etched cleanly on the glass.`,

    packaging_flatlay: `MEDIUM: Tactile Brand Packaging & Unboxing Studio Flat-Lay (4:3).
SCENE: Crisp overhead commercial studio photograph on a neutral matte mineral surface showing the EXACT product from the reference image arranged artfully alongside its bespoke rigid matte paperboard presentation box, precision molded pulp tray, embossed cotton-paper specification card printed with "${displayHeadline.toUpperCase()}" and "${brandName.toUpperCase()}", and clean geometric shadows.`,
  };

  const refinementClause = customNote?.trim()
    ? `\nADDITIONAL ART DIRECTION NOTE FROM USER: ${customNote.trim()} (apply while strictly keeping the exact same product from the reference image and strictly ZERO people).`
    : '';

  return [
    consistencyLock,
    sceneByMedium[mediumId],
    `ART DIRECTION MOOD: ${moodCue}`,
    refinementClause,
    ZERO_PEOPLE_DIRECTIVE,
  ]
    .filter(Boolean)
    .join('\n\n');
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '50mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/brand/analyze-upload', async (req, res) => {
    try {
      const { imageBase64, mimeType, brandName, productName, tagline, description, mood } =
        req.body as {
          imageBase64?: string;
          mimeType?: string;
          brandName?: string;
          productName?: string;
          tagline?: string;
          description?: string;
          mood?: ArtMoodId;
        };

      const ai = getAiClient();
      const safeBrand = (brandName || 'STUDIO').trim();
      const safeProduct = (productName || 'Hero Object').trim();
      const safeDesc = (description || 'Sculptural consumer product').trim();
      const safeMood: ArtMoodId = mood || 'architectural';

      if (!imageBase64) {
        const spec = await buildIdentitySpec(ai, {
          brandName: safeBrand,
          productName: safeProduct,
          tagline: tagline || '',
          description: safeDesc,
          mood: safeMood,
        });
        res.json({ identitySpec: spec });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                data: imageBase64,
                mimeType: mimeType || 'image/jpeg',
              },
            },
            {
              text: `Inspect this product photo and produce a strict visual consistency specification so an image model reproduces this exact physical product identically across billboards, newspapers, and social posts.
Brand: ${safeBrand}
Product: ${safeProduct}
User Notes: ${safeDesc}
Tagline: ${tagline || '(none)'}
Return concrete silhouette, materials, markings, and 3 palette hex colors. Never describe people.`,
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              canonicalSummary: { type: Type.STRING },
              materialsAndFinish: { type: Type.STRING },
              silhouetteAndForm: { type: Type.STRING },
              labelAndMarkings: { type: Type.STRING },
              paletteHexes: { type: Type.ARRAY, items: { type: Type.STRING } },
              headlineSuggestion: { type: Type.STRING },
              subheadSuggestion: { type: Type.STRING },
            },
            required: [
              'canonicalSummary',
              'materialsAndFinish',
              'silhouetteAndForm',
              'labelAndMarkings',
              'paletteHexes',
              'headlineSuggestion',
              'subheadSuggestion',
            ],
          },
        },
      });

      const identitySpec = JSON.parse((response.text ?? '{}').trim()) as ProductIdentitySpec;
      res.json({ identitySpec });
    } catch (err) {
      const parsed = parseGeminiError(err);
      res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
  });

  app.post('/api/brand/anchor', async (req, res) => {
    try {
      const { brandName, productName, tagline, description, mood, modelTier } = req.body as {
        brandName?: string;
        productName?: string;
        tagline?: string;
        description?: string;
        mood?: ArtMoodId;
        modelTier?: ModelTier;
      };

      if (!description || !description.trim()) {
        throw new ApiRouteError(
          400,
          'Please describe your product before generating the Master Studio Anchor.',
          'VALIDATION_ERROR',
        );
      }

      const safeBrand = (brandName || 'ATELIER').trim();
      const safeProduct = (productName || 'Signature Product').trim();
      const safeTagline = (tagline || '').trim();
      const safeMood: ArtMoodId = mood || 'architectural';
      const model = getNanoBananaModel(modelTier);

      const ai = getAiClient();

      const identitySpec = await buildIdentitySpec(ai, {
        brandName: safeBrand,
        productName: safeProduct,
        tagline: safeTagline,
        description: description.trim(),
        mood: safeMood,
      });

      const anchorPrompt = `MASTER STUDIO PRODUCT ANCHOR PHOTOGRAPH (1:1).
Create a crisp, unmistakable flagship studio product photograph of ONE physical object: "${safeProduct}" by "${safeBrand}".
PHYSICAL SPECIFICATION:
- Core Object: ${identitySpec.canonicalSummary}
- Silhouette & Form: ${identitySpec.silhouetteAndForm}
- Materials & Finish: ${identitySpec.materialsAndFinish}
- Markings & Typography: ${identitySpec.labelAndMarkings}
- User Description: ${description.trim()}

STAGING & LIGHTING:
Centered hero composition resting on a clean architectural honed stone plinth against a smooth, uncluttered neutral gallery seamless backdrop. Crisp diffused commercial studio side lighting revealing authentic surface texture, clean specular reflections, and true-to-life geometry. Shot on medium format 80mm lens, tack-sharp focus across the entire product so it can serve as a canonical visual reference for billboards, print newspapers, and social ads.
ART DIRECTION MOOD: ${getMoodCue(safeMood)}

${ZERO_PEOPLE_DIRECTIVE}`;

      const imageConfig: { aspectRatio: string; imageSize?: string } = {
        aspectRatio: '1:1',
      };
      if (model === 'gemini-nano-banana-3') {
        imageConfig.imageSize = '2K';
      }

      const response = await withRetry(() =>
        ai.models.generateContent({
          model,
          contents: {
            parts: [{ text: anchorPrompt }],
          },
          config: {
            imageConfig,
          },
        }),
      );

      const extracted = extractImagePart(response);
      res.json({
        imageDataUrl: `data:${extracted.mimeType};base64,${extracted.base64}`,
        mimeType: extracted.mimeType,
        identitySpec,
        modelUsed: model,
      });
    } catch (err) {
      const parsed = parseGeminiError(err);
      res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
  });

  app.post('/api/brand/medium', async (req, res) => {
    try {
      const {
        anchorImageBase64,
        anchorMimeType,
        brandName,
        productName,
        tagline,
        description,
        mood,
        identitySpec,
        mediumId,
        customNote,
        modelTier,
      } = req.body as {
        anchorImageBase64?: string;
        anchorMimeType?: string;
        brandName?: string;
        productName?: string;
        tagline?: string;
        description?: string;
        mood?: ArtMoodId;
        identitySpec?: ProductIdentitySpec;
        mediumId?: MediumId;
        customNote?: string;
        modelTier?: ModelTier;
      };

      if (!anchorImageBase64 || !mediumId || !MEDIUM_BY_ID[mediumId]) {
        throw new ApiRouteError(
          400,
          'A locked Product Anchor image and valid medium selection are required.',
          'VALIDATION_ERROR',
        );
      }

      const medium = MEDIUM_BY_ID[mediumId];
      const safeBrand = (brandName || 'ATELIER').trim();
      const safeProduct = (productName || 'Signature Product').trim();
      const safeMood: ArtMoodId = mood || 'architectural';
      const safeSpec: ProductIdentitySpec = identitySpec || {
        canonicalSummary: description || safeProduct,
        materialsAndFinish: 'Match reference product materials identically.',
        silhouetteAndForm: 'Match reference product silhouette identically.',
        labelAndMarkings: `${safeBrand} ${safeProduct}`,
        paletteHexes: ['#141416', '#E5E5E0', '#1D4ED8'],
        headlineSuggestion: safeProduct.toUpperCase(),
        subheadSuggestion: tagline || safeBrand,
      };

      const model = getNanoBananaModel(modelTier);
      const ai = getAiClient();

      const prompt = buildMediumPrompt({
        mediumId,
        brandName: safeBrand,
        productName: safeProduct,
        tagline: tagline || '',
        description: description || '',
        mood: safeMood,
        identitySpec: safeSpec,
        customNote,
      });

      const imageConfig: { aspectRatio: string; imageSize?: string } = {
        aspectRatio: medium.aspectRatio,
      };
      if (model === 'gemini-nano-banana-3') {
        imageConfig.imageSize = '2K';
      }

      const response = await withRetry(() =>
        ai.models.generateContent({
          model,
          contents: {
            parts: [
              {
                inlineData: {
                  data: anchorImageBase64,
                  mimeType: anchorMimeType || 'image/jpeg',
                },
              },
              {
                text: prompt,
              },
            ],
          },
          config: {
            imageConfig,
          },
        }),
      );

      const extracted = extractImagePart(response);
      res.json({
        mediumId,
        imageDataUrl: `data:${extracted.mimeType};base64,${extracted.base64}`,
        mimeType: extracted.mimeType,
        modelUsed: model,
      });
    } catch (err) {
      const parsed = parseGeminiError(err);
      res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Brand Builder server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start Brand Builder server:', err);
  process.exit(1);
});
