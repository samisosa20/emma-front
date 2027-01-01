import { createAuthClient } from "better-auth/react";
import type { Session } from "@/share/components/SessionProvider";

const baseAuthClient = createAuthClient({
  baseURL: typeof window !== "undefined"
    ? window.location.origin
    : (process.env.NEXT_PUBLIC_INTERNAL_API_URL || "http://localhost:3030"),
  basePath: "/api/auth",
});

type BaseSessionHookResult = ReturnType<typeof baseAuthClient.useSession>;

export const authClient = baseAuthClient as Omit<
  typeof baseAuthClient,
  "useSession"
> & {
  useSession: () => Omit<BaseSessionHookResult, "data"> & {
    data: Session | null;
  };
};