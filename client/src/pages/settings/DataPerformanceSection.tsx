import React from "react";
import { Database, Zap, Activity } from "lucide-react";
import { SettingsSection, SettingsCard, SettingsRow, Toggle, NumberInput } from "./SettingsSection";

interface DataPerfSectionProps {
  prefs: {
    autoRefresh: boolean;
    performanceMode: boolean;
    scannerRefreshInterval: number;
    heatmapRefreshInterval: number;
  };
  onUpdate: (updates: Partial<DataPerfSectionProps["prefs"]>) => void;
  isSaving: boolean;
}

export function DataPerformanceSection({ prefs, onUpdate, isSaving }: DataPerfSectionProps) {
  return (
    <SettingsSection
      title="Data & Performance"
      description="Control how often data refreshes and how much motion the interface uses."
      icon={Database}
      accentClass="text-violet-400"
      bgClass="bg-violet-500/10"
    >
      <div className="space-y-0">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Refresh</p>
        <SettingsCard>
          <SettingsRow
            label="Auto Refresh"
            description="Refresh prices, scanners and heatmaps on a timer. Turn off to refresh only with the Refresh buttons."
          >
            <Toggle
              checked={prefs.autoRefresh}
              onChange={(v) => onUpdate({ autoRefresh: v })}
              disabled={isSaving}
              accentClass="bg-violet-500"
            />
          </SettingsRow>
          <SettingsRow label="Scanner Refresh" description="How often the scanner pages refresh their results">
            <NumberInput
              value={prefs.scannerRefreshInterval}
              onChange={(v) => onUpdate({ scannerRefreshInterval: v })}
              min={30}
              max={3600}
              step={30}
              suffix="seconds"
              disabled={isSaving || !prefs.autoRefresh}
            />
          </SettingsRow>
          <SettingsRow label="Heatmap Refresh" description="How often sector heatmaps refresh">
            <NumberInput
              value={prefs.heatmapRefreshInterval}
              onChange={(v) => onUpdate({ heatmapRefreshInterval: v })}
              min={30}
              max={3600}
              step={30}
              suffix="seconds"
              disabled={isSaving || !prefs.autoRefresh}
            />
          </SettingsRow>
        </SettingsCard>
        <p className="text-xs text-muted-foreground mt-2 px-1">
          Market data comes from free public sources and is cached for about a minute, so intervals under 30 seconds would not return newer numbers.
        </p>
        {!prefs.autoRefresh && (
          <p className="text-xs text-warning mt-2 px-1 flex items-center gap-1.5">
            <Activity className="w-3 h-3" aria-hidden="true" />
            Auto refresh is off. Data updates only when you press Refresh.
          </p>
        )}
      </div>

      <div className="space-y-0 mt-6">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Performance</p>
        <SettingsCard>
          <SettingsRow
            label="Performance Mode"
            description="Turn off animations and transitions. Helps on slower devices."
          >
            <Toggle
              checked={prefs.performanceMode}
              onChange={(v) => onUpdate({ performanceMode: v })}
              disabled={isSaving}
              accentClass="bg-violet-500"
            />
          </SettingsRow>
        </SettingsCard>
        {prefs.performanceMode && (
          <p className="text-xs text-muted-foreground mt-2 px-1 flex items-center gap-1.5">
            <Zap className="w-3 h-3" aria-hidden="true" />
            Performance mode is on. Animations and transitions are off.
          </p>
        )}
      </div>
    </SettingsSection>
  );
}
