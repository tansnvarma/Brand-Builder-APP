import type { ArtMoodId, MediumDefinition, MediumId } from '../types/brand.ts';

export const CAMPAIGN_MEDIUMS: MediumDefinition[] = [
  {
    id: 'billboard',
    name: 'Highway & Urban Billboard',
    shortName: 'Billboard',
    category: 'Out of Home',
    aspectRatio: '16:9',
    dimensionsLabel: '16:9 · Outdoor Steel Frame',
    summary: 'Monumental illuminated roadside billboard above a quiet, uninhabited architectural avenue at dusk.',
    defaultSelected: true,
    bentoSpan: 'wide',
  },
  {
    id: 'newspaper',
    name: 'Broadsheet Newspaper Ad',
    shortName: 'Newspaper',
    category: 'Print',
    aspectRatio: '3:4',
    dimensionsLabel: '3:4 · Halftone Newsprint',
    summary: 'Full-page editorial broadsheet advertisement photographed on a sunlit stone table with authentic ink texture.',
    defaultSelected: true,
    bentoSpan: 'tall',
  },
  {
    id: 'social_post',
    name: 'Social Feed Post',
    shortName: 'Social Post',
    category: 'Digital',
    aspectRatio: '1:1',
    dimensionsLabel: '1:1 · Square Editorial Feed',
    summary: 'Crisp still-life campaign composition on sculpted stone plinths with directional architectural shadows.',
    defaultSelected: true,
    bentoSpan: 'square',
  },
  {
    id: 'magazine_spread',
    name: 'Print Magazine Spread',
    shortName: 'Magazine',
    category: 'Print',
    aspectRatio: '4:3',
    dimensionsLabel: '4:3 · Double-Page Glossy',
    summary: 'Open design monograph double-page spread photographed overhead on natural linen and travertine.',
    defaultSelected: true,
    bentoSpan: 'landscape',
  },
  {
    id: 'transit_poster',
    name: 'Transit Shelter Poster',
    shortName: 'Transit Poster',
    category: 'Out of Home',
    aspectRatio: '3:4',
    dimensionsLabel: '3:4 · Backlit Street Lightbox',
    summary: 'Glass street-level backlit poster frame at calm dawn with wet asphalt reflections on an empty boulevard.',
    defaultSelected: false,
    bentoSpan: 'tall',
  },
  {
    id: 'social_story',
    name: 'Vertical Story Campaign',
    shortName: 'Social Story',
    category: 'Digital',
    aspectRatio: '9:16',
    dimensionsLabel: '9:16 · Full-Bleed Mobile',
    summary: 'High-impact vertical frame with sculptural pedestal staging and crisp typographic poster composition.',
    defaultSelected: false,
    bentoSpan: 'tall',
  },
  {
    id: 'window_display',
    name: 'Flagship Window Display',
    shortName: 'Storefront',
    category: 'Retail',
    aspectRatio: '16:9',
    dimensionsLabel: '16:9 · Gallery Vitrine',
    summary: 'Minimalist boutique facade at twilight with museum spotlights illuminating the product inside glass vitrines.',
    defaultSelected: false,
    bentoSpan: 'wide',
  },
  {
    id: 'packaging_flatlay',
    name: 'Tactile Packaging Suite',
    shortName: 'Packaging',
    category: 'Retail',
    aspectRatio: '4:3',
    dimensionsLabel: '4:3 · Unboxing Flat-Lay',
    summary: 'Overhead studio arrangement pairing the exact product with custom rigid box packaging and blind-embossed card.',
    defaultSelected: false,
    bentoSpan: 'landscape',
  },
];

export const MEDIUM_BY_ID: Record<MediumId, MediumDefinition> = CAMPAIGN_MEDIUMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MediumId, MediumDefinition>,
);

export const ART_MOODS: Array<{
  id: ArtMoodId;
  label: string;
  description: string;
  promptCue: string;
}> = [
  {
    id: 'architectural',
    label: 'Architectural',
    description: 'Clean stone, honed plaster, crisp directional daylight, Swiss grid poise.',
    promptCue:
      'Minimalist architectural art direction, honed limestone and pale plaster surfaces, crisp directional daylight, Swiss International typographic layout, calm museum-grade precision.',
  },
  {
    id: 'editorial',
    label: 'Warm Editorial',
    description: 'Natural linen, travertine, golden afternoon window shadows, Leica 35mm grain.',
    promptCue:
      'Refined editorial print direction, tactile raw linen, pale travertine, angled late-afternoon window shadows, subtle 35mm medium-format film grain, understated serif typography.',
  },
  {
    id: 'monochrome',
    label: 'Graphic Stark',
    description: 'High-contrast tonal framing, brushed steel, bold black-and-bone editorial tension.',
    promptCue:
      'Stark graphic design direction, high-contrast bone white and deep charcoal surfaces, raw concrete and brushed aluminum accents, bold Swiss grotesque typography, razor-sharp studio shadows.',
  },
  {
    id: 'nocturnal',
    label: 'Nocturnal Studio',
    description: 'Obsidian slate, sculpted rim lighting, moody twilight glow, quiet luxury.',
    promptCue:
      'Nocturnal studio art direction, dark slate and matte obsidian surfaces, sculpted architectural rim lighting, moody twilight atmosphere, high-contrast gallery illumination.',
  },
];

export interface StarterBriefPreset {
  id: string;
  label: string;
  brandName: string;
  productName: string;
  tagline: string;
  description: string;
  mood: ArtMoodId;
}

export const STARTER_PRESETS: StarterBriefPreset[] = [
  {
    id: 'monolith-lamp',
    label: 'Monolith 04 Lamp',
    brandName: 'ATELIER KOVA',
    productName: 'Monolith 04',
    tagline: 'Architectural Light, Untethered.',
    description:
      'A cordless minimalist table lamp with a heavy cylindrical matte obsidian anodized aluminum base, a precision brushed silver collar ring engraved with MONOLITH 04, and a seamless hand-frosted translucent alabaster glass dome casting a warm gallery glow.',
    mood: 'architectural',
  },
  {
    id: 'veloce-carafe',
    label: 'Veloce Cold-Brew Carafe',
    brandName: 'SOLIS LAB',
    productName: 'Veloce 01',
    tagline: 'Precision Extraction in Cobalt Glass.',
    description:
      'A sculptural borosilicate glass cold-brew coffee carafe tinted in deep translucent cobalt blue, featuring a fluted vertical ridge texture, a satin brushed stainless steel pouring collar, and a precision matte black machined aluminum stopper.',
    mood: 'editorial',
  },
  {
    id: 'kuro-turntable',
    label: 'Kuro Acoustic Turntable',
    brandName: 'KURO AUDIO',
    productName: 'Deck Nine',
    tagline: 'Pure Analog Mass.',
    description:
      'A belt-driven minimalist vinyl turntable crafted from a solid monolithic plinth of bead-blasted charcoal aluminum, featuring a heavy machined brass platter, a sleek carbon-fiber straight tonearm, and a single knurled solid steel speed dial.',
    mood: 'nocturnal',
  },
  {
    id: 'solaire-serum',
    label: 'Verre Botanical Elixir',
    brandName: 'MAISON VERRE',
    productName: 'No. 07 Cellular Oil',
    tagline: 'Cold-Pressed Clarity.',
    description:
      'A heavy-bottomed square apothecary dropper bottle in smoked olive-green translucent glass, topped with a matte travertine-stone cylindrical cap and dark charcoal pipette, bearing a crisp textured cotton-paper white front label with clean black serif typography reading NO. 07.',
    mood: 'monochrome',
  },
];
