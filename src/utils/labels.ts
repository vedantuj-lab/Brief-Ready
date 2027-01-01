import type { RequirementCategory } from '../types/brief';

/**
 * User-facing labels for the internal requirement classification values.
 * Internal category keys ('confirmed' | 'unclear' | 'missing') are unchanged —
 * this only controls what is displayed.
 */
export function requirementCategoryLabel(
  category: RequirementCategory
): string {
  if (category === 'confirmed') return 'Specified';
  if (category === 'unclear') return 'Needs Clarification';
  return 'Not Provided';
}

/**
 * Neutral, client-friendly descriptions of a requirement's assessment state.
 * Used wherever a status needs to be communicated without classification jargon.
 */
export function assessmentDescription(category: RequirementCategory): string {
  if (category === 'confirmed') return 'Details provided by the client.';
  if (category === 'unclear') return 'Additional details required.';
  return 'Awaiting client information.';
}
