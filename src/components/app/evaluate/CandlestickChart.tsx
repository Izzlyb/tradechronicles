"use client";

import { useRef, useEffect } from "react";
import { useTheme } from "next-themes";
import {
  createChart,
  ColorType,
  CrosshairMode,
  type UTCTimestamp,
} from "lightweight-charts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export interface OhlcBar {
  date: string;      // ISO date string (e.g. "2025-01-15T14:30:00.000Z")
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

interface CandlestickChartProps {
  data: OhlcBar[];
  title: string;
  isLoading?: boolean;
  height?: number;
}

const toTime = (d: string): UTCTimestamp =>
  Math.floor(new Date(d).getTime() / 1000) as UTCTimestamp;

export function CandlestickChart({
  data,
  title,
  isLoading,
  height = 280,
}: CandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<ReturnType<typeof createChart> | null>(null);
  const { resolvedTheme } = useTheme();

  // Create / recreate chart when data changes
  useEffect(() => {
    if (!containerRef.current || data.length === 0) return;

    const isDark = resolvedTheme === "dark";

    const chart = createChart(containerRef.current, {
      width: containerRef.current.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: isDark ? "rgba(148,163,184,0.9)" : "rgba(71,85,105,0.9)",
      },
      grid: {
        vertLines: {
          color: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)",
        },
        horzLines: {
          color: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)",
        },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
      },
      rightPriceScale: {
        borderVisible: false,
      },
      timeScale: {
        borderVisible: false,
        timeVisible: true,
        secondsVisible: false,
      },
      handleScroll: true,
      handleScale: true,
    });

    chartRef.current = chart;

    // Candlestick series
    const candleSeries = chart.addCandlestickSeries({
      upColor: "#22c55e",
      downColor: "#ef4444",
      borderUpColor: "#22c55e",
      borderDownColor: "#ef4444",
      wickUpColor: "#22c55e",
      wickDownColor: "#ef4444",
    });

    candleSeries.setData(
      data.map((bar) => ({
        time: toTime(bar.date),
        open: bar.open,
        high: bar.high,
        low: bar.low,
        close: bar.close,
      }))
    );

    // Volume histogram (only if data has volume)
    const hasVolume = data.some((b) => b.volume != null);
    if (hasVolume) {
      const volumeSeries = chart.addHistogramSeries({
        color: "rgba(100,149,237,0.3)",
        priceFormat: { type: "volume" },
        priceScaleId: "volume",
      });

      chart.priceScale("volume").applyOptions({
        scaleMargins: { top: 0.8, bottom: 0 },
      });

      volumeSeries.setData(
        data
          .filter((bar) => bar.volume != null)
          .map((bar) => ({
            time: toTime(bar.date),
            value: bar.volume!,
            color:
              bar.close >= bar.open
                ? "rgba(34,197,94,0.3)"
                : "rgba(239,68,68,0.3)",
          }))
      );
    }

    chart.timeScale().fitContent();

    // Responsive resize
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        chart.applyOptions({ width: entry.contentRect.width });
      }
    });
    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
      chart.remove();
      chartRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, height]);

  // Theme sync — update colors without recreating the chart
  useEffect(() => {
    if (!chartRef.current) return;
    const isDark = resolvedTheme === "dark";
    chartRef.current.applyOptions({
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: isDark ? "rgba(148,163,184,0.9)" : "rgba(71,85,105,0.9)",
      },
      grid: {
        vertLines: {
          color: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)",
        },
        horzLines: {
          color: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)",
        },
      },
    });
  }, [resolvedTheme]);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent className="px-2 pb-3 pt-0">
        {isLoading ? (
          <Skeleton className="rounded-md w-full" style={{ height }} />
        ) : data.length === 0 ? (
          <div
            className="flex items-center justify-center text-xs text-muted-foreground"
            style={{ height }}
          >
            No data
          </div>
        ) : (
          <div ref={containerRef} style={{ height, width: "100%" }} />
        )}
      </CardContent>
    </Card>
  );
}
