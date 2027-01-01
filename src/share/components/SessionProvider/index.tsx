"use client";

import { createContext, useContext } from "react";

export interface SessionLookupItem {
  id: string;
  name?: string;
  code?: string;
  symbol?: string | null;
  flag?: string | null;
}

export interface SessionUser {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  email: string;
  emailVerified: boolean;
  name: string;
  image?: string | null | undefined;
  isConfirmed?: boolean;
  confirmedEmailAt?: Date | string | null;
  badgeId?: string | null;
}

export interface Session {
  user: SessionUser;
  session: {
    id: string;
    createdAt: Date;
    updatedAt: Date;
    userId: string;
    expiresAt: Date;
    token: string;
    ipAddress?: string | null | undefined;
    userAgent?: string | null | undefined;
  };
  periods?: SessionLookupItem[];
  badges?: SessionLookupItem[];
  accountTypes?: SessionLookupItem[];
  groupCategories?: SessionLookupItem[];
}

interface SessionContextValue {
  session: Session | null;
}

const SessionContext = createContext<SessionContextValue>({
  session: null,
});

export function SessionProvider({
  session,
  children,
}: {
  session: Session | null;
  children: React.ReactNode;
}) {
  return (
    <SessionContext.Provider value={{ session }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  return useContext(SessionContext);
}
