import { Printer } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { StudentCard } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/context";
import { useFormatDate } from "@/lib/dates";
import { downloadFile } from "@/lib/files";
import { initials } from "@/lib/format";
import { errorMessage } from "@/lib/forms";

/** The school ID card, on screen, with the same details as the printed one. */
export function StudentIdCard({ card, pdfPath }: { card: StudentCard; pdfPath: string }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const school = useAuth().membership?.school;
  const [busy, setBusy] = useState(false);
  const details = [
    { label: t("family.card.number"), value: card.student_number, mono: true },
    { label: t("family.card.class"), value: card.class_name },
    { label: t("family.card.born"), value: card.date_of_birth ? formatDate(card.date_of_birth) : "" },
    { label: t("family.card.year"), value: card.academic_year_name },
  ].filter((row) => row.value);

  const print = async () => {
    setBusy(true);
    try {
      await downloadFile(pdfPath);
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid max-w-md gap-4">
      <article aria-label={t("family.card.title")} className="bg-card overflow-hidden rounded-xl border shadow-sm">
        <header className="bg-sidebar flex items-center gap-3 px-4 py-3 text-white">
          {school?.logo_url && <img src={school.logo_url} alt="" className="size-9 rounded-md bg-white object-contain" />}
          <div className="min-w-0">
            <p className="leading-tight font-semibold">{school?.name}</p>
            <p className="text-sidebar-foreground text-xs">{t("family.card.title")}</p>
          </div>
        </header>
        <div aria-hidden="true" className="brand-line h-1" />
        <div className="flex gap-4 p-4">
          {card.photo_url ? (
            <img src={card.photo_url} alt="" className="h-28 w-22 shrink-0 rounded-lg object-cover" />
          ) : (
            <span
              aria-hidden="true"
              className="bg-navy-soft text-navy-ink flex h-28 w-22 shrink-0 items-center justify-center rounded-lg text-2xl font-semibold"
            >
              {initials(card.full_name)}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-lg leading-tight font-semibold">{card.full_name}</p>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
              {details.map((row) => (
                <div key={row.label} className={row.mono ? "col-span-2" : undefined}>
                  <dt className="text-muted-foreground text-xs">{row.label}</dt>
                  <dd className={row.mono ? "font-mono font-semibold" : "font-medium"}>{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </article>
      <Button variant="outline" className="justify-self-start" disabled={busy} onClick={() => void print()}>
        <Printer /> {t("family.card.print")}
      </Button>
    </div>
  );
}
