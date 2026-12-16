import type { MessageKey } from "@/i18n/messages";

import type { OriginTag, RefSections, RefStatus } from "./types";

export const categoryKey = (code: string): MessageKey | null => {
  const k = `med.cat.${code}` as MessageKey;
  return CATEGORY_CODES.includes(code) ? k : null;
};
export const CATEGORY_CODES = [
  "MED_VET_ANTIBIOTIC",
  "MED_VET_PARASITE",
  "MED_VET_PAIN",
  "MED_VET_OTHER",
  "MED_GENERAL",
  "VACCINE",
  "MED_VET_ANTIHISTAMINE",
  "MED_VET_SKIN",
  "MED_VET_REPRO",
  "SUP_VET",
  "SUP_VIT_MIN",
  "SUP_CALCIUM",
  "SUP_LIVER",
  "SUP_MILK",
  "SUP_DIGESTIVE",
  "SUP_PROBIOTIC",
  "SUP_TOXIN",
  "SUP_ELECTROLYTE",
  "SUP_GROWTH",
  "SUP_IMMUNE",
  "SUP_PREMIX",
  "SUP_GENERAL",
];

export const originKey = (o: OriginTag): MessageKey => `med.origin.${o}`;
export const refStatusKey = (s: RefStatus): MessageKey => `med.ref.${s}`;

export const REF_STATUS_BADGE: Record<RefStatus, string> = {
  PENDING: "secondary",
  FOUND: "success",
  PARTIAL: "warning",
  NOT_FOUND: "secondary",
  ERROR: "danger",
};

export const SECTION_ORDER: Array<keyof RefSections> = [
  "boxedWarning",
  "contraindications",
  "warnings",
  "indications",
  "dosage",
  "pregnancy",
  "adverseReactions",
  "interactions",
];
export const sectionKey = (k: keyof RefSections): MessageKey => `ref.sec.${k}`;
