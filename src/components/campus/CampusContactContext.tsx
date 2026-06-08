import { createContext, useContext } from "react";

export interface CampusContactContextValue {
  slug: string;
  schoolName: string;
  courseCodes: string[];
}

export const CampusContactContext = createContext<CampusContactContextValue | null>(null);

export const useCampusContact = () => useContext(CampusContactContext);
