"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

const PortalContainerContext = createContext<HTMLDivElement | null | undefined>(undefined);

export function ThemePortal({ children }: { children: ReactNode }) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);

  return (
    <PortalContainerContext.Provider value={container}>
      {children}
      <div data-theme-portal="" ref={setContainer} />
    </PortalContainerContext.Provider>
  );
}

export function useThemePortal() {
  const container = useContext(PortalContainerContext);
  if (container === undefined) throw new Error("El diálogo debe estar dentro de ThemeScope.");
  return container;
}
