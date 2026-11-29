import type { TFunction } from 'i18next';
import type { AsrSchool, CalculationMethod } from '../domain/settings';

/**
 * Labels for setting values come from i18n (`settings.asr`, `settings.methods`).
 * Asr: `standard` is the shadow-length rule of the Maliki, Shafi'i and Hanbali
 * schools (asr-i evvel), as published by Diyanet: "Maliki/Şafii/Hanbeli"
 * (owner decision 2026-11-29); `hanafi` is asr-i sani: "Hanefi".
 */
export function asrSchoolLabel(t: TFunction, school: AsrSchool): string {
  return t(`settings.asr.${school}`);
}

export function methodLabel(t: TFunction, method: CalculationMethod): string {
  return t(`settings.methods.${method}`);
}
