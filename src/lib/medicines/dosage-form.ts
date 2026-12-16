/** Maps the free-text dosage form of a medicine ("IM/IV Injection", "Tablet (Enteric Coated)", "Oral Powder"...) to an icon + colour. */

export type FormKind =
  | "injection"
  | "tablet"
  | "bolus"
  | "capsule"
  | "liquid"
  | "suspension"
  | "drops"
  | "powder"
  | "topical"
  | "spray"
  | "pour_on"
  | "vaccine"
  | "other";

// Icon names are literal strings so `npm run icons` (scripts/build-icons.mjs) bundles them.
export const FORM_ICON: Record<FormKind, { icon: string; tone: string }> = {
  injection: { icon: "solar:syringe-bold-duotone", tone: "danger" },
  tablet: { icon: "solar:pill-bold-duotone", tone: "primary" },
  bolus: { icon: "solar:pills-2-bold-duotone", tone: "primary" },
  capsule: { icon: "bx:bxs-capsule", tone: "warning" },
  liquid: { icon: "solar:bottle-bold-duotone", tone: "info" },
  suspension: { icon: "solar:flask-bold-duotone", tone: "info" },
  drops: { icon: "solar:dropper-bold-duotone", tone: "info" },
  powder: { icon: "solar:bag-4-bold-duotone", tone: "success" },
  topical: { icon: "solar:test-tube-minimalistic-bold-duotone", tone: "secondary" },
  spray: { icon: "bx:bxs-spray-can", tone: "secondary" },
  pour_on: { icon: "solar:waterdrop-bold-duotone", tone: "secondary" },
  vaccine: { icon: "solar:shield-plus-bold-duotone", tone: "success" },
  other: { icon: "solar:medical-kit-bold-duotone", tone: "secondary" },
};

export function formKind(form: string | null | undefined): FormKind {
  const f = (form ?? "").toLowerCase();
  if (!f) return "other";
  if (/vaccine/.test(f)) return "vaccine";
  if (/pour/.test(f)) return "pour_on";
  if (/spray|aerosol|inhaler/.test(f)) return "spray";
  if (/inject|infusion|\biv\b|\bim\b|\bsc\b|vial/.test(f)) return "injection";
  if (/bolus/.test(f)) return "bolus";
  if (/drop/.test(f)) return "drops";
  if (/capsule|softgel/.test(f)) return "capsule";
  if (/tablet|lozenge|caplet/.test(f)) return "tablet";
  if (/suspension/.test(f)) return "suspension";
  if (/cream|ointment|gel|lotion|paste|hand rub|shampoo|patch/.test(f)) return "topical";
  if (/powder|sachet|granul|premix/.test(f)) return "powder";
  if (/syrup|solution|liquid|elixir|tonic|emulsion|mouth/.test(f)) return "liquid";
  return "other";
}
