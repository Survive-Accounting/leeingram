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
    // VAs can import leads, but the campus dropdown is limited to their assigned campuses
    canImportLeads: isLee || isVa,
    canEditAllLeads: isLee,
    canAssignCampuses: isLee,
  };
}
