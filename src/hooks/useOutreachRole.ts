import { useIsLee } from "@/components/AccessRestrictedGuard";
import { useVaAccount } from "@/hooks/useVaAccount";

/**
 * Outreach role resolution.
 * - Lee → full admin (import, templates, edit everything).
 * - Any other VA (e.g. King) → view, send (50/day cap), notes, status only.
 */
export function useOutreachRole() {
  const isLee = useIsLee();
  const { vaAccount } = useVaAccount();
  const isVa = !!vaAccount;
  return {
    isLee,
    isVa: isVa && !isLee,
    canEditTemplates: isLee,
    canImportLeads: isLee,
    canEditAllLeads: isLee,
  };
}
