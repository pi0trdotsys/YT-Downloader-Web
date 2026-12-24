import { X } from "lucide-react";
import { useLanguage } from "@/lib/i18n/useLanguage";
import { errorKey } from "@/lib/downloader/errors";
import { formatBytes, formatEta, formatSpeed, type DownloadJob } from "./types";

interface TransferPanelProps {
  job?: DownloadJob | undefined;
  onCancel?: (jobId: string) => void;
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1.5">
      <span className="label-mono block text-[10px]">{label}</span>
      <span className="block truncate font-mono text-xs tabular-nums text-foreground/90 sm:text-sm">
        {value}
      </span>
    </div>
  );
}

export function TransferPanel({ job, onCancel }: TransferPanelProps) {
  const { t } = useLanguage();
  const knownError = job ? errorKey(job) : undefined;
  const progress = job?.progress ?? 0;
  const active = job?.status === "downloading";
  const indeterminate = job?.status === "resolving" || job?.status === "queued";

  return (
    <div className="glass relative space-y-6 rounded-2xl p-5 sm:p-7">
      <span aria-hidden className="absolute inset-x-6 top-0 hairline-top opacity-60" />

      {/* Procent, status i „Anuluj" nie mieszczą się obok siebie na telefonie:
          przycisk schodzi tam pod status, a na bardzo wąskim ekranie oba pod
          procent. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-display text-5xl leading-none tabular-nums tracking-tight sm:text-6xl">
          {progress.toFixed(1)}
          <span className="ml-1 font-mono text-lg text-muted-foreground sm:text-xl">%</span>
        </span>
        <div className="ml-auto flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-3">
          <span
            className={`flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[10px] tracking-[0.2em] uppercase ${
              job?.status === "error"
                ? "border-destructive/45 text-destructive"
                : "border-border/70 text-muted-foreground"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                active || indeterminate
                  ? "bg-primary [animation:breathe_1.6s_ease-in-out_infinite]"
                  : job?.status === "error"
                    ? "bg-destructive"
                    : "bg-muted-foreground/50"
              }`}
            />
            {t(`status.${job?.status ?? "idle"}`)}
          </span>
          {active && job ? (
            <button
              type="button"
              aria-label={t("transfer.cancel")}
              onClick={() => onCancel?.(job.id)}
              className="flex items-center gap-1.5 rounded-full border border-border/70 px-3 py-1.5 font-mono text-[10px] tracking-[0.16em] uppercase text-muted-foreground transition-colors duration-300 hover:border-destructive/60 hover:text-destructive"
            >
              <X className="size-3" strokeWidth={1.5} />
              {t("common.cancel")}
            </button>
          ) : null}
        </div>
      </div>

      <div
        className={`h-[3px] w-full overflow-hidden rounded-full bg-border/50 ${
          indeterminate ? "scanline" : ""
        }`}
        role="progressbar"
        aria-valuenow={indeterminate ? undefined : Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full bg-linear-to-r from-primary/60 to-primary transition-[width] duration-700 ease-out ${
            active ? "shimmer" : ""
          }`}
          style={{ width: `${indeterminate ? 0 : progress}%` }}
        />
      </div>

      <div className="grid grid-cols-2 gap-5 border-t border-border/50 pt-5 sm:grid-cols-3">
        <Metric
          label={t("transfer.downloaded")}
          value={`${formatBytes(job?.downloadedBytes)} / ${formatBytes(job?.totalBytes)}`}
        />
        <Metric label={t("transfer.speed")} value={formatSpeed(job?.speedBytesPerSec)} />
        <Metric label={t("transfer.eta")} value={formatEta(job?.etaSec)} />
      </div>

      {knownError || job?.error ? (
        <p className="font-mono text-[11px] text-destructive">
          {knownError ? t(knownError) : job?.error}
        </p>
      ) : null}
    </div>
  );
}
