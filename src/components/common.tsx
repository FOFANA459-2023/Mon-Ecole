import { AlertCircle, Loader2, SearchX } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router";

import { sectionOf } from "@/app/nav";
import logo from "@/assets/brand/logo.webp";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ToneIcon } from "@/components/tone";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";

/** The logo reduced to its essentials (cap, open book, the three-colour ring) for small sizes. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("size-8", className)}>
      <circle cx="32" cy="32" r="30" fill="#fff" />
      <g fill="none" strokeWidth="4" strokeLinecap="round">
      <path d="M6.6 43.8A28 28 0 0 1 18 7.8" stroke="#e1050c" />
      <path d="M18 7.8A28 28 0 0 1 46 7.8" stroke="#fbc800" />
      <path d="M46 7.8A28 28 0 0 1 46 56.2" stroke="#07893f" />
      <path d="M46 56.2A28 28 0 0 1 6.6 43.8" stroke="#fbc800" />
      </g>
      <path d="M32 14 11 23l21 9 21-9z" fill="#01245a" />
      <path d="M21 29.5v5.2c0 2.8 5 5 11 5s11-2.2 11-5v-5.2L32 34.3z" fill="#01245a" />
      <path d="M14.5 24.8v9" stroke="#01245a" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M32 50.5c-4.5-4.2-11-5.3-18.5-4.3l3.8-6.2c5.8-.3 11 1.3 14.7 5 3.7-3.7 8.9-5.3 14.7-5l3.8 6.2c-7.5-1-14 .1-18.5 4.3z" fill="#01245a" />
    </svg>
  );
}

/** The full logo, for the places with room to read it. */
export function BrandLogo({ className }: { className?: string }) {
  return <img src={logo} alt="Mon École" width={640} height={640} className={cn("size-48", className)} />;
}

/** The title of a page, next to the icon and colour its section has in the menu. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  const section = sectionOf(useLocation().pathname);
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          {section && <ToneIcon icon={section.icon} tone={section.tone} className="size-10 [&_svg]:size-5" />}
          <h1 className="min-w-0 text-2xl font-semibold tracking-tight text-balance break-words">{title}</h1>
        </div>
        {description && <p className="text-muted-foreground mt-1.5 max-w-prose text-sm">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? (
        <p className="text-destructive text-xs" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-muted-foreground text-xs">{hint}</p>
      )}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("text-muted-foreground size-5 animate-spin", className)} aria-hidden="true" />;
}

export function FullPageSpinner() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-svh items-center justify-center" role="status" aria-label={t("common.loading")}>
      <Spinner className="size-8" />
    </div>
  );
}

/** A failed load. Pass the query's `error` so a record that does not exist (or is out of the user's reach)
 * says so instead of offering a retry that cannot help. */
export function QueryError({ onRetry, error }: { onRetry?: () => void; error?: unknown }) {
  const { t } = useTranslation();
  if (error instanceof ApiError && error.status === 404) {
    return (
      <Alert>
        <SearchX />
        <AlertTitle>{t("errors.notFoundTitle")}</AlertTitle>
        <AlertDescription>{t("errors.notFoundBody")}</AlertDescription>
      </Alert>
    );
  }
  return (
    <Alert variant="destructive">
      <AlertCircle />
      <AlertTitle>{t("errors.loadFailed")}</AlertTitle>
      {onRetry && (
        <AlertDescription>
          <Button variant="outline" size="sm" className="mt-2" onClick={onRetry}>
            {t("common.retry")}
          </Button>
        </AlertDescription>
      )}
    </Alert>
  );
}

export function EmptyState({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      {icon && (
        <div className="bg-navy-soft text-navy-ink mb-2 flex size-14 items-center justify-center rounded-full [&_svg]:size-6">
          {icon}
        </div>
      )}
      <p className="font-medium">{title}</p>
      {children && <div className="text-muted-foreground max-w-md text-sm">{children}</div>}
    </div>
  );
}

export function Pagination({
  page,
  pageSize,
  count,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  count: number;
  onPageChange: (page: number) => void;
}) {
  const { t } = useTranslation();
  const pages = Math.max(1, Math.ceil(count / pageSize));
  return (
    <div className="text-muted-foreground flex items-center justify-between gap-2 border-t px-4 py-3 text-sm">
      <span>{t("common.results", { count })}</span>
      <div className="flex items-center gap-2">
        <span className="hidden sm:inline">{t("common.pageOf", { page, pages })}</span>
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          {t("common.previous")}
        </Button>
        <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onPageChange(page + 1)}>
          {t("common.next")}
        </Button>
      </div>
    </div>
  );
}
