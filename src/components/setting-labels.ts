import type { AsrSchool } from '../domain/settings';

/**
 * Turkish labels for setting values (until NK-074 externalizes texts).
 * Asr: `standard` is the shadow-length rule of the Maliki, Shafi'i and
 * Hanbali schools (asr-i evvel), as published by Diyanet (owner decision
 * 2026-11-29); `hanafi` is asr-i sani.
 */
export const ASR_SCHOOL_LABELS: Record<AsrSchool, string> = {
  standard: 'Maliki/Şafii/Hanbeli',
  hanafi: 'Hanefi',
};
