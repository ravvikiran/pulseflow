import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, ExternalLink, ArrowUp, ArrowDown, ChevronsUpDown } from "lucide-react";
import { Link } from "wouter";
import { Sparkline } from "@/components/Sparkline";
import { trpc } from "@/lib/trpc";

export interface AssetRow {
  symbol: string;
  name?: string;
  price?: number;
  changePercent?: number;
  change?: number;
  volume?: number;
  sector?: string;
  exchange?: string;
  currency?: string;
  score?: number;
  extra?: Record<string, string | number>;
}

interface AssetTableProps {
  assets: AssetRow[];
  title?: string;
  showRank?: boolean;
  showSector?: boolean;
  showScore?: boolean;
  showVolume?: boolean;
  /** Show an inline trend sparkline column (hidden on small screens). */
  showSparkline?: boolean;
  linkPrefix?: string;
  emptyMessage?: string;
  compact?: boolean;
  className?: string;
}

function formatPrice(price: number, currency?: string): string {
  // Sub-dollar coins (PEPE, SHIB) need more decimals or they show as 0.
  const digits = Math.abs(price) >= 1 ? 2 : Math.abs(price) >= 0.01 ? 4 : 8;
  if (currency === "INR") return `₹${price.toLocaleString("en-IN", { maximumFractionDigits: digits })}`;
  if (currency === "USD") return `$${price.toLocaleString("en-US", { maximumFractionDigits: digits })}`;
  return price.toLocaleString(undefined, { maximumFractionDigits: digits });
}

type SortKey = "symbol" | "sector" | "price" | "changePercent" | "volume" | "score";
type SortState = { key: SortKey; dir: "asc" | "desc" } | null;

function SortHeader({
  label, sortKey, sort, onSort, align = "right", className,
}: {
  label: string; sortKey: SortKey; sort: SortState; onSort: (k: SortKey) => void;
  align?: "left" | "right"; className?: string;
}) {
  const active = sort?.key === sortKey ? sort.dir : null;
  return (
    <th
      scope="col"
      aria-sort={active === "asc" ? "ascending" : active === "desc" ? "descending" : "none"}
      className={cn("px-1 py-1 text-2xs font-semibold text-muted-foreground uppercase tracking-wider", align === "left" ? "text-left" : "text-right", className)}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          "inline-flex items-center gap-1 rounded px-2 py-1 uppercase tracking-wider hover:text-foreground focus-ring",
          active && "text-foreground"
        )}
      >
        {label}
        {active === "asc" ? <ArrowUp className="w-3 h-3" aria-hidden="true" />
          : active === "desc" ? <ArrowDown className="w-3 h-3" aria-hidden="true" />
          : <ChevronsUpDown className="w-3 h-3 opacity-50" aria-hidden="true" />}
      </button>
    </th>
  );
}

function formatVolume(vol: number): string {
  if (vol >= 1e9) return `${(vol / 1e9).toFixed(2)}B`;
  if (vol >= 1e6) return `${(vol / 1e6).toFixed(2)}M`;
  if (vol >= 1e3) return `${(vol / 1e3).toFixed(1)}K`;
  return vol.toString();
}

export function AssetTable({
  assets, title, showRank = false, showSector = false, showScore = false,
  showVolume = false, showSparkline = false, linkPrefix = "/assets", emptyMessage = "No assets found",
  compact = false, className
}: AssetTableProps) {
  const [sort, setSort] = useState<SortState>(null);
  // Click cycles: highest first, lowest first, back to the original order.
  const onSort = (key: SortKey) =>
    setSort(prev => (prev?.key !== key ? { key, dir: "desc" } : prev.dir === "desc" ? { key, dir: "asc" } : null));
  const rows = useMemo(() => {
    if (!sort) return assets;
    const sign = sort.dir === "asc" ? 1 : -1;
    return [...assets].sort((a, b) => {
      const av = a[sort.key], bv = b[sort.key];
      if (av == null && bv == null) return 0;
      if (av == null) return 1; // missing values always last
      if (bv == null) return -1;
      return typeof av === "string" || typeof bv === "string"
        ? sign * String(av).localeCompare(String(bv))
        : sign * ((av as number) - (bv as number));
    });
  }, [assets, sort]);

  // Real trend lines: the last ~20 daily closes from the server (cached upstream).
  const sparkSymbols = showSparkline ? assets.slice(0, 40).map(a => a.symbol) : [];
  const { data: sparklines } = trpc.assets.sparklines.useQuery(
    { symbols: sparkSymbols },
    { enabled: sparkSymbols.length > 0, staleTime: 5 * 60_000 }
  );

  if (assets.length === 0) {
    return (
      <div className={cn("pf-card p-6 text-center text-muted-foreground text-sm", className)}>
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className={cn("pf-card overflow-hidden", className)}>
      {title && (
        <div className="px-4 py-3 border-b border-border">
          <span className="text-sm font-semibold text-foreground">{title}</span>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full pf-table">
          <thead>
            <tr className="border-b border-border">
              {showRank && <th scope="col" className="text-left px-3 py-2 text-2xs font-semibold text-muted-foreground uppercase tracking-wider w-8">#</th>}
              <SortHeader label="Symbol" sortKey="symbol" sort={sort} onSort={onSort} align="left" />
              {showSector && <SortHeader label="Sector" sortKey="sector" sort={sort} onSort={onSort} align="left" className="hidden md:table-cell" />}
              <SortHeader label="Price" sortKey="price" sort={sort} onSort={onSort} />
              <SortHeader label="Change" sortKey="changePercent" sort={sort} onSort={onSort} />
              {showSparkline && <th scope="col" className="text-right px-3 py-2 text-2xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Trend</th>}
              {showVolume && <SortHeader label="Volume" sortKey="volume" sort={sort} onSort={onSort} className="hidden lg:table-cell" />}
              {showScore && <SortHeader label="Score" sortKey="score" sort={sort} onSort={onSort} />}
            </tr>
          </thead>
          <tbody>
            {rows.map((asset, idx) => {
              const isPositive = (asset.changePercent ?? 0) >= 0;
              return (
                <tr key={asset.symbol} className="border-b border-border/50 hover:bg-accent/30 transition-colors">
                  {showRank && (
                    <td className="px-3 py-2 text-xs text-muted-foreground tabular-nums">{idx + 1}</td>
                  )}
                  <td className={cn("px-3", compact ? "py-1.5" : "py-2.5")}>
                    <Link href={`${linkPrefix}/${asset.symbol}`}>
                      <div className="flex items-center gap-2 group cursor-pointer">
                        <div className="w-7 h-7 rounded bg-primary/10 flex items-center justify-center shrink-0">
                          <span className="text-3xs font-bold text-primary">{asset.symbol.slice(0, 2)}</span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors">{asset.symbol}</span>
                            <ExternalLink className="w-2.5 h-2.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                          {asset.name && !compact && (
                            <div className="text-2xs text-muted-foreground truncate max-w-[120px]">{asset.name}</div>
                          )}
                        </div>
                      </div>
                    </Link>
                  </td>
                  {showSector && (
                    <td className="px-3 py-2 hidden md:table-cell">
                      <span className="text-2xs text-muted-foreground truncate max-w-[100px] block">{asset.sector ?? "—"}</span>
                    </td>
                  )}
                  <td className="px-3 py-2 text-right">
                    <span className="text-xs font-mono tabular-nums text-foreground">
                      {asset.price != null ? formatPrice(asset.price, asset.currency) : "—"}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <div className={cn("flex items-center justify-end gap-0.5 text-xs font-medium tabular-nums",
                      isPositive ? "text-bull" : "text-bear"
                    )}>
                      {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      <span>{isPositive ? "+" : ""}{(asset.changePercent ?? 0).toFixed(2)}%</span>
                    </div>
                  </td>
                  {showSparkline && (
                    <td className="px-3 py-2 hidden sm:table-cell">
                      <div className="flex justify-end">
                        {sparklines?.[asset.symbol] ? (
                          <Sparkline
                            data={sparklines[asset.symbol]}
                            width={60}
                            height={20}
                            color={isPositive ? "bull" : "bear"}
                            strokeWidth={1.25}
                            showArea={false}
                          />
                        ) : (
                          <span className="text-2xs text-muted-foreground">—</span>
                        )}
                      </div>
                    </td>
                  )}
                  {showVolume && (
                    <td className="px-3 py-2 text-right hidden lg:table-cell">
                      <span className="text-2xs text-muted-foreground tabular-nums">{asset.volume != null ? formatVolume(asset.volume) : "—"}</span>
                    </td>
                  )}
                  {showScore && (
                    <td className="px-3 py-2 text-right">
                      {asset.score != null ? (
                        <span className={cn("score-badge text-2xs",
                          asset.score >= 70 ? "bg-bull/15 text-bull" : asset.score >= 40 ? "bg-neutral/15 text-neutral" : "bg-bear/15 text-bear"
                        )}>{asset.score}</span>
                      ) : "—"}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
