export type StudioMainCategory =
  | 'Holidays'
  | 'Weddings'
  | 'Birthdays'
  | 'Baby Shower'
  | 'Graduation'
  | 'Custom';

export type MajorHolidaySubcategory =
  | 'Christmas'
  | "New Year's Eve"
  | "Valentine's Day"
  | 'Easter'
  | "Mother's Day"
  | "Father's Day"
  | 'Fourth of July'
  | 'Halloween'
  | 'Thanksgiving';

export type MinorHolidaySubcategory =
  | 'Lunar New Year'
  | 'Mardi Gras'
  | "Galentine's Day"
  | "St. Patrick's Day"
  | 'Cinco de Mayo'
  | 'Hanukkah'
  | 'Kwanzaa'
  | 'Game Day / Watch Party'
  | 'Oktoberfest';

export type HolidaySubcategory =
  | MajorHolidaySubcategory
  | MinorHolidaySubcategory;

export const STUDIO_MAIN_CATEGORIES: StudioMainCategory[] = [
  'Holidays',
  'Weddings',
  'Birthdays',
  'Baby Shower',
  'Graduation',
  'Custom',
];

/** Curated main categories displayed in the compact Featured Spotlight grid (1 per category) */
export const SPOTLIGHT_MAIN_CATEGORIES: StudioMainCategory[] = [
  'Holidays',
  'Weddings',
  'Birthdays',
  'Baby Shower',
  'Graduation',
];

export const MAJOR_HOLIDAY_SUBCATEGORIES: MajorHolidaySubcategory[] = [
  'Christmas',
  "New Year's Eve",
  "Valentine's Day",
  'Easter',
  "Mother's Day",
  "Father's Day",
  'Fourth of July',
  'Halloween',
  'Thanksgiving',
];

export const MINOR_HOLIDAY_SUBCATEGORIES: MinorHolidaySubcategory[] = [
  'Lunar New Year',
  'Mardi Gras',
  "Galentine's Day",
  "St. Patrick's Day",
  'Cinco de Mayo',
  'Hanukkah',
  'Kwanzaa',
  'Game Day / Watch Party',
  'Oktoberfest',
];

export const ALL_HOLIDAY_SUBCATEGORIES: HolidaySubcategory[] = [
  ...MAJOR_HOLIDAY_SUBCATEGORIES,
  ...MINOR_HOLIDAY_SUBCATEGORIES,
];

/**
 * Normalizes legacy or remote category strings into the 6 unified StudioMainCategory values.
 */
export function normalizeStudioCategory(raw?: string | null): StudioMainCategory {
  const value = (raw || '').trim();
  if (value === 'Holidays') return 'Holidays';
  if (value === 'Weddings' || value === 'Weddings & Bridal') return 'Weddings';
  if (value === 'Birthdays' || value === 'Dinner & Cocktail') return 'Birthdays';
  if (value === 'Baby Shower' || value === 'Baby Showers') return 'Baby Shower';
  if (value === 'Graduation') return 'Graduation';
  if (value === 'Custom' || value === 'Minimalist') return 'Custom';
  return 'Custom';
}

export type ElementMainCategory =
  | 'Holidays'
  | 'Weddings'
  | 'Birthdays'
  | 'Baby Shower'
  | 'Graduation'
  | 'General / Accents'
  | 'Custom';

export const ELEMENT_ADMIN_CATEGORIES: Exclude<ElementMainCategory, 'Custom'>[] = [
  'Holidays',
  'Weddings',
  'Birthdays',
  'Baby Shower',
  'Graduation',
  'General / Accents',
];

export const ELEMENT_MAIN_CATEGORIES: ElementMainCategory[] = [
  ...ELEMENT_ADMIN_CATEGORIES,
  'Custom',
];

export const ELEMENT_SPOTLIGHT_CATEGORIES: Exclude<ElementMainCategory, 'Custom'>[] = [
  'Holidays',
  'Weddings',
  'Birthdays',
  'Baby Shower',
  'Graduation',
  'General / Accents',
];

export function normalizeElementCategory(raw?: string | null): ElementMainCategory {
  const value = (raw || '').trim();
  if (value === 'Holidays') return 'Holidays';
  if (value === 'Weddings' || value === 'Weddings & Bridal') return 'Weddings';
  if (value === 'Birthdays') return 'Birthdays';
  if (value === 'Baby Shower' || value === 'Baby & Kids' || value === 'Baby Showers') {
    return 'Baby Shower';
  }
  if (value === 'Graduation') return 'Graduation';
  if (
    value === 'General / Accents' ||
    value === 'Dividers' ||
    value === 'Badges & Stamps'
  ) {
    return 'General / Accents';
  }
  if (value === 'Custom') return 'Custom';
  return 'General / Accents';
}

export function normalizeHolidaySubcategory(
  raw?: string | null
): HolidaySubcategory | null {
  if (!raw) return null;
  return ALL_HOLIDAY_SUBCATEGORIES.includes(raw as HolidaySubcategory)
    ? (raw as HolidaySubcategory)
    : null;
}

/**
 * Best-effort holiday sub-category inference for legacy/starter holiday items
 * that don't have an explicit `subcategory` stored yet.
 */
export function inferHolidaySubcategory(
  name: string,
  id = ''
): HolidaySubcategory | null {
  const hay = `${name} ${id}`.toLowerCase();
  if (/christmas|holly|pine|ornament|santa|xmas|winter|snowflake|festive|wreath|noel/.test(hay)) {
    return 'Christmas';
  }
  if (/new year|nye|midnight|champagne|firework|countdown/.test(hay)) {
    return "New Year's Eve";
  }
  if (/galentine/.test(hay)) return "Galentine's Day";
  if (/valentine|heart|cupid/.test(hay)) return "Valentine's Day";
  if (/easter|bunny|pastel egg/.test(hay)) return 'Easter';
  if (/mother/.test(hay)) return "Mother's Day";
  if (/father/.test(hay)) return "Father's Day";
  if (/fourth|4th of july|independence|patriotic/.test(hay)) return 'Fourth of July';
  if (/halloween|spooky|pumpkin|ghost|witch/.test(hay)) return 'Halloween';
  if (/thanksgiving|harvest|autumn|pumpkin pie|turkey/.test(hay)) return 'Thanksgiving';
  if (/lunar|chinese new year/.test(hay)) return 'Lunar New Year';
  if (/mardi gras|carnival/.test(hay)) return 'Mardi Gras';
  if (/patrick|shamrock|irish/.test(hay)) return "St. Patrick's Day";
  if (/cinco|fiesta/.test(hay)) return 'Cinco de Mayo';
  if (/hanukkah|chanukah|menorah/.test(hay)) return 'Hanukkah';
  if (/kwanzaa/.test(hay)) return 'Kwanzaa';
  if (/game day|super bowl|watch party|tailgate|football/.test(hay)) {
    return 'Game Day / Watch Party';
  }
  if (/oktoberfest|beer fest/.test(hay)) return 'Oktoberfest';
  return null;
}
