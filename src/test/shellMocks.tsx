import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import createClient, { type Client, type ClientOptions, type Middleware } from "openapi-fetch";
import type { AuthContextValue, AuthUser, Role } from "forge_shell/auth";
import type { ApiErrorInfo } from "forge_shell/api";
import type { ToastContextValue, ToastTone } from "forge_shell/toast";
import type { ModalShellProps } from "forge_shell/ui";

export const ALL_ROLES: Role[] = ["steward", "master_smith", "smith", "patron"];

const CSRF_HEADER = "X-Forge-CSRF";
const CSRF_VALUE = "1";
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

let currentTestUser: AuthUser | null = {
  id: "11111111-1111-1111-1111-111111111111",
  email: "elrond@rivendell.elf",
  display_name: "Elrond",
  roles: ["steward"],
  status: "active",
  created_at: "2026-12-13T10:00:00Z",
  updated_at: "2026-12-13T10:00:00Z",
};

export function setMockAuthUser(user: AuthUser | null) {
  currentTestUser = user;
}

export function useAuth(): AuthContextValue {
  const hasRole = (role: Role) => Boolean(currentTestUser?.roles.includes(role));
  return {
    user: currentTestUser,
    isLoading: false,
    login: async () => {},
    logout: async () => {},
    hasRole,
    isSteward: hasRole("steward"),
    isWorker: hasRole("smith") || hasRole("master_smith"),
    canManageProfiles: hasRole("steward") || hasRole("master_smith"),
  };
}

interface ToastItem {
  id: number;
  tone: ToastTone;
  title: string;
  description?: string;
}

const MockToastContext = createContext<ToastContextValue | null>(null);
let nextToastId = 1;

export function MockToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const pushToast = (tone: ToastTone, title: string, description?: string) => {
    setToasts((prev) => [...prev, { id: nextToastId++, tone, title, description }]);
  };
  return (
    <MockToastContext.Provider value={{ pushToast }}>
      {children}
      <div aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} role="status" data-tone={t.tone}>
            <p>{t.title}</p>
            {t.description && <p>{t.description}</p>}
          </div>
        ))}
      </div>
    </MockToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(MockToastContext);
  if (!ctx) {
    return { pushToast: () => {} };
  }
  return ctx;
}

export function getApiOrigin(): string {
  return "http://localhost:8080";
}

const authMiddleware: Middleware = {
  onRequest({ request }) {
    if (
      MUTATING_METHODS.has(request.method.toUpperCase()) &&
      !request.headers.has(CSRF_HEADER)
    ) {
      request.headers.set(CSRF_HEADER, CSRF_VALUE);
    }
    return request;
  },
};

export function getAuthMiddleware(): Middleware {
  return authMiddleware;
}

export function createAuthenticatedClient<Paths extends object>(
  options?: Omit<ClientOptions, "baseUrl">,
): Client<Paths> {
  const client = createClient<Paths>({
    baseUrl: getApiOrigin(),
    credentials: "same-origin",
    fetch: (req) => globalThis.fetch(req),
    ...options,
  });
  client.use(authMiddleware);
  return client;
}

export function extractApiError(
  error: unknown,
  fallback = "Unexpected error communicating with the Forge",
): ApiErrorInfo {
  if (error && typeof error === "object") {
    const rec = error as Record<string, unknown>;
    return {
      code: typeof rec.code === "string" ? rec.code : "error",
      message: typeof rec.message === "string" ? rec.message : fallback,
      requestId: typeof rec.request_id === "string" ? rec.request_id : undefined,
    };
  }
  return { code: "error", message: fallback };
}

export function ModalShell({
  ariaLabel,
  title,
  titleAdornment,
  subtitle,
  size = "md",
  variant = "default",
  onClose,
  children,
}: ModalShellProps): ReactNode {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      data-size={size}
      data-variant={variant}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div>
        <h3>{title}</h3>
        {titleAdornment}
        {subtitle && <p>{subtitle}</p>}
        <button type="button" onClick={onClose} aria-label="Close modal">
          Close
        </button>
        {children}
      </div>
    </div>
  );
}

export function RoleBadge({ role }: { role: Role }): ReactNode {
  return <span>{role}</span>;
}

export function StatusBadge({ status }: { status: string | boolean }): ReactNode {
  const active = status === true || status === "active";
  return <span>{active ? "Active" : "Deactivated"}</span>;
}
