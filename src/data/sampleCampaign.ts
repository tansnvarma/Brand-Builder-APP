import type { CampaignRecord } from '../types/brand';

export const SAMPLE_CAMPAIGN: CampaignRecord = {
  id: 'sample-monolith-04',
  createdAt: 1796880750000,
  updatedAt: 1796880755000,
  isSample: true,
  brief: {
    brandName: 'ATELIER KOVA',
    productName: 'Monolith 04',
    tagline: 'Architectural Light, Untethered.',
    description:
      'A cordless minimalist table lamp with a heavy cylindrical matte obsidian anodized aluminum base, a precision brushed silver collar ring engraved with MONOLITH 04, and a seamless hand-frosted translucent alabaster glass dome casting a warm gallery glow.',
    mood: 'architectural',
    modelTier: 'standard',
  },
  anchorImageUrl: '/src/assets/images/showcase_lamp_anchor_1796880752465.jpg',
  anchorSource: 'sample',
  anchorModelUsed: 'gemini-3.1-flash-lite-image',
  identitySpec: {
    canonicalSummary:
      'Monolith 04 cordless architectural table lamp pairing a weighted matte obsidian anodized aluminum cylinder with a softly luminous hand-frosted alabaster glass dome.',
    materialsAndFinish:
      'Matte black bead-blasted anodized aluminum cylinder, satin brushed stainless collar ring, translucent honed alabaster glass shade.',
    silhouetteAndForm:
      'Strict vertical cylindrical column supporting a balanced hemispherical dome at a 1.65:1 width-to-stem proportion.',
    labelAndMarkings:
      'Fine laser-engraved MONOLITH 04 typography centered cleanly along the brushed silver neck collar.',
    paletteHexes: ['#141416', '#EFE8DC', '#C9C9C4'],
    headlineSuggestion: 'MONOLITH 04',
    subheadSuggestion: 'Architectural Light, Untethered.',
  },
  selectedMediums: ['billboard', 'newspaper', 'social_post', 'magazine_spread'],
  shots: {
    billboard: {
      id: 'sample-shot-billboard',
      mediumId: 'billboard',
      status: 'ready',
      imageUrl: '/src/assets/images/showcase_lamp_billboard_1796880754613.jpg',
      modelUsed: 'gemini-3.1-flash-lite-image',
      generatedAt: 1796880754000,
    },
    newspaper: {
      id: 'sample-shot-newspaper',
      mediumId: 'newspaper',
      status: 'ready',
      imageUrl: '/src/assets/images/showcase_lamp_newspaper_1796880755561.jpg',
      modelUsed: 'gemini-3.1-flash-lite-image',
      generatedAt: 1796880755000,
    },
    social_post: {
      id: 'sample-shot-social',
      mediumId: 'social_post',
      status: 'ready',
      imageUrl: '/src/assets/images/showcase_lamp_social_1796880754602.jpg',
      modelUsed: 'gemini-3.1-flash-lite-image',
      generatedAt: 1796880754500,
    },
  },
};
