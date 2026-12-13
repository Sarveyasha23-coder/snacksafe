import { Nutrients } from "./scoring";

export type MacroShare = { carbohydrate: number; fat: number; protein: number };

/** Scale per-100 g label values to a chosen portion. Missing values stay missing. */
export function forPortion(nutrients: Nutrients, grams: number): Nutrients {
  const safeGrams = Number.isFinite(grams) ? Math.min(500, Math.max(1, grams)) : 100;
  const factor = safeGrams / 100;
  return Object.fromEntries(
    Object.entries(nutrients).map(([key, value]) => [key, value === undefined ? undefined : value * factor])
  ) as Nutrients;
}

/** Returns energy-contributing macro percentages only when all three values are present. */
export function macroShare(nutrients: Nutrients): MacroShare | null {
  const carbohydrate = nutrients.carbohydrate;
  const fat = nutrients.fat;
  const protein = nutrients.protein;
  if (carbohydrate === undefined || fat === undefined || protein === undefined) return null;
  const carbEnergy = carbohydrate * 4;
  const fatEnergy = fat * 9;
  const proteinEnergy = protein * 4;
  const total = carbEnergy + fatEnergy + proteinEnergy;
  if (!Number.isFinite(total) || total <= 0) return null;
  return {
    carbohydrate: Math.round((carbEnergy / total) * 100),
    fat: Math.round((fatEnergy / total) * 100),
    protein: Math.round((proteinEnergy / total) * 100)
  };
}
