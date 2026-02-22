"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Loader2, Plus, Trash2 } from "lucide-react";
import type { OptionLeg } from "@/types";

// Use string fields to avoid Zod v4 coerce type inference issues with react-hook-form.
// Numeric parsing happens in the submit handler.
const tradeSchema = z.object({
  symbol: z.string().min(1, "Symbol is required"),
  side: z.enum(["long", "short"]).optional(),
  entryPrice: z.string().optional(),
  exitPrice: z.string().optional(),
  size: z.string().optional(),
  openedAt: z.string().min(1, "Open date is required"),
  closedAt: z.string().optional(),
  notes: z.string().optional(),
});

type TradeValues = z.infer<typeof tradeSchema>;

interface TradeFormProps {
  defaultValues?: Partial<TradeValues> & { tradeType?: "stock" | "options" };
  tradeId?: string;
  onSuccess?: () => void;
}

// --- Options leg helpers ---
function makeNewLeg(): OptionLeg {
  return {
    id: crypto.randomUUID(),
    action: "buy",
    type: "call",
    strike: "",
    expiry: "",
    quantity: "1",
    premium: "",
  };
}

function applyPreset(strategy: string): OptionLeg[] {
  const buyCall = (): OptionLeg => ({ ...makeNewLeg(), action: "buy", type: "call" });
  const sellCall = (): OptionLeg => ({ ...makeNewLeg(), action: "sell", type: "call" });
  const buyPut = (): OptionLeg => ({ ...makeNewLeg(), action: "buy", type: "put" });
  const sellPut = (): OptionLeg => ({ ...makeNewLeg(), action: "sell", type: "put" });

  switch (strategy) {
    case "vertical-call":  return [buyCall(), sellCall()];
    case "vertical-put":   return [buyPut(), sellPut()];
    case "straddle":       return [buyCall(), buyPut()];
    case "strangle":       return [buyCall(), buyPut()];
    case "iron-condor":    return [buyPut(), sellPut(), sellCall(), buyCall()];
    case "butterfly":      return [buyCall(), sellCall(), sellCall(), buyCall()];
    case "calendar":       return [sellCall(), buyCall()];
    default:               return [makeNewLeg()];
  }
}

export function TradeForm({ defaultValues, tradeId, onSuccess }: TradeFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [tradeType, setTradeType] = useState<"stock" | "options">(
    defaultValues?.tradeType ?? "stock"
  );
  const [optionLegs, setOptionLegs] = useState<OptionLeg[]>([makeNewLeg()]);
  const [optionStrategy, setOptionStrategy] = useState("custom");

  const form = useForm<TradeValues>({
    resolver: zodResolver(tradeSchema),
    defaultValues: {
      symbol: "",
      side: undefined,
      entryPrice: "",
      exitPrice: "",
      size: "",
      openedAt: new Date().toISOString().slice(0, 16),
      closedAt: "",
      notes: "",
      ...defaultValues,
    },
  });

  // Options leg state helpers
  function updateLeg(id: string, field: keyof OptionLeg, value: string) {
    setOptionLegs((prev) =>
      prev.map((leg) => (leg.id === id ? { ...leg, [field]: value } : leg))
    );
  }
  function removeLeg(id: string) {
    setOptionLegs((prev) => prev.filter((leg) => leg.id !== id));
  }
  function addLeg() {
    setOptionLegs((prev) => [...prev, makeNewLeg()]);
  }
  function handleStrategyChange(strategy: string) {
    setOptionStrategy(strategy);
    if (strategy !== "custom") setOptionLegs(applyPreset(strategy));
  }

  // Options aggregate stats
  const netDebitCredit = optionLegs.reduce((acc, leg) => {
    const qty = parseFloat(leg.quantity) || 0;
    const premium = parseFloat(leg.premium) || 0;
    const sign = leg.action === "buy" ? -1 : 1;
    return acc + sign * premium * qty * 100;
  }, 0);
  const totalContracts = optionLegs.reduce(
    (acc, leg) => acc + (parseFloat(leg.quantity) || 0),
    0
  );

  async function onSubmit(values: TradeValues) {
    let entryPrice: number;
    let size: number;
    let side: "long" | "short";
    let exitPrice: number | undefined;

    if (tradeType === "stock") {
      entryPrice = parseFloat(values.entryPrice ?? "");
      size = parseFloat(values.size ?? "");
      if (!values.side) {
        form.setError("side" as keyof TradeValues, { message: "Side is required" });
        return;
      }
      side = values.side as "long" | "short";
      if (isNaN(entryPrice) || entryPrice <= 0) {
        form.setError("entryPrice", { message: "Enter a valid positive number" });
        return;
      }
      if (isNaN(size) || size <= 0) {
        form.setError("size", { message: "Enter a valid positive number" });
        return;
      }
      const rawExit = values.exitPrice ? parseFloat(values.exitPrice) : undefined;
      if (values.exitPrice && (isNaN(rawExit!) || rawExit! <= 0)) {
        form.setError("exitPrice", { message: "Enter a valid positive number" });
        return;
      }
      exitPrice = rawExit;
    } else {
      // Derive stock-compatible fields from option legs
      if (optionLegs.length === 0) {
        toast.error("Add at least one option leg");
        return;
      }
      side = netDebitCredit <= 0 ? "long" : "short"; // net debit → long, net credit → short
      entryPrice = Math.abs(netDebitCredit) / Math.max(totalContracts, 1) / 100 || 0.01;
      size = Math.max(totalContracts, 1);
    }

    setIsLoading(true);
    try {
      const url = tradeId ? `/api/trades/${tradeId}` : "/api/trades";
      const method = tradeId ? "PATCH" : "POST";

      const body: Record<string, unknown> = {
        symbol: values.symbol.toUpperCase(),
        side,
        entryPrice,
        size,
        notes: values.notes || undefined,
        openedAt: values.openedAt,
        closedAt: values.closedAt || undefined,
        tradeType,
      };

      if (tradeType === "stock") {
        body.exitPrice = exitPrice;
      } else {
        body.optionLegs = optionLegs;
        body.optionStrategy = optionStrategy;
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        toast.error(data.message ?? "Failed to save trade");
        return;
      }

      toast.success(tradeId ? "Trade updated" : "Trade created");
      onSuccess?.();
      if (!tradeId) router.push("/trades");
      else router.refresh();
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
        {/* Instrument type selector */}
        <div className="flex items-center gap-3">
          <Label className="text-sm font-medium shrink-0">Instrument</Label>
          <Select
            value={tradeType}
            onValueChange={(v) => setTradeType(v as "stock" | "options")}
            disabled={isLoading}
          >
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="stock">Stock</SelectItem>
              <SelectItem value="options">Options</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Symbol (always shown) */}
        <FormField
          control={form.control}
          name="symbol"
          render={({ field }) => (
            <FormItem>
              <FormLabel htmlFor="symbol">Symbol</FormLabel>
              <FormControl>
                <Input
                  id="symbol"
                  placeholder="AAPL"
                  disabled={isLoading}
                  className="max-w-40"
                  {...field}
                  onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {tradeType === "stock" ? (
          <>
            {/* Stock: Side + prices + size */}
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="side"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Side</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      disabled={isLoading}
                    >
                      <FormControl>
                        <SelectTrigger aria-label="Select trade side">
                          <SelectValue placeholder="Select side" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="long">Long</SelectItem>
                        <SelectItem value="short">Short</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <FormField
                control={form.control}
                name="entryPrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel htmlFor="entryPrice">Entry Price</FormLabel>
                    <FormControl>
                      <Input
                        id="entryPrice"
                        type="number"
                        step="any"
                        placeholder="0.00"
                        disabled={isLoading}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="exitPrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel htmlFor="exitPrice">Exit Price</FormLabel>
                    <FormControl>
                      <Input
                        id="exitPrice"
                        type="number"
                        step="any"
                        placeholder="0.00 (optional)"
                        disabled={isLoading}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="size"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel htmlFor="size">Size / Qty</FormLabel>
                    <FormControl>
                      <Input
                        id="size"
                        type="number"
                        step="any"
                        placeholder="100"
                        disabled={isLoading}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </>
        ) : (
          <>
            {/* Options: strategy dropdown + leg table */}
            <div className="flex items-center gap-2">
              <Label className="text-xs whitespace-nowrap">Strategy</Label>
              <Select value={optionStrategy} onValueChange={handleStrategyChange}>
                <SelectTrigger className="h-8 text-xs w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="custom">Custom</SelectItem>
                  <SelectItem value="vertical-call">Vertical Call Spread</SelectItem>
                  <SelectItem value="vertical-put">Vertical Put Spread</SelectItem>
                  <SelectItem value="straddle">Straddle</SelectItem>
                  <SelectItem value="strangle">Strangle</SelectItem>
                  <SelectItem value="iron-condor">Iron Condor</SelectItem>
                  <SelectItem value="butterfly">Butterfly</SelectItem>
                  <SelectItem value="calendar">Calendar Spread</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs w-10">#</TableHead>
                    <TableHead className="text-xs">Action</TableHead>
                    <TableHead className="text-xs">Type</TableHead>
                    <TableHead className="text-xs">Strike</TableHead>
                    <TableHead className="text-xs">Expiry</TableHead>
                    <TableHead className="text-xs w-16">Qty</TableHead>
                    <TableHead className="text-xs w-24">Premium</TableHead>
                    <TableHead className="text-xs w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {optionLegs.map((leg, idx) => (
                    <TableRow key={leg.id}>
                      <TableCell className="text-xs text-muted-foreground">{idx + 1}</TableCell>
                      <TableCell>
                        <Select value={leg.action} onValueChange={(v) => updateLeg(leg.id, "action", v)}>
                          <SelectTrigger className="h-7 text-xs w-20">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="buy">Buy</SelectItem>
                            <SelectItem value="sell">Sell</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Select value={leg.type} onValueChange={(v) => updateLeg(leg.id, "type", v)}>
                          <SelectTrigger className="h-7 text-xs w-20">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="call">Call</SelectItem>
                            <SelectItem value="put">Put</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="any"
                          placeholder="185.00"
                          className="h-7 text-xs w-24"
                          value={leg.strike}
                          onChange={(e) => updateLeg(leg.id, "strike", e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="date"
                          className="h-7 text-xs w-32"
                          value={leg.expiry}
                          onChange={(e) => updateLeg(leg.id, "expiry", e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min="1"
                          step="1"
                          placeholder="1"
                          className="h-7 text-xs w-16"
                          value={leg.quantity}
                          onChange={(e) => updateLeg(leg.id, "quantity", e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="any"
                          placeholder="2.50"
                          className="h-7 text-xs w-24"
                          value={leg.premium}
                          onChange={(e) => updateLeg(leg.id, "premium", e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => removeLeg(leg.id)}
                          aria-label="Remove leg"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={addLeg} className="h-7 text-xs">
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Leg
              </Button>
              {optionLegs.length > 0 && (
                <>
                  <Badge variant={netDebitCredit >= 0 ? "default" : "outline"} className="text-xs">
                    {netDebitCredit >= 0
                      ? `Credit: +$${netDebitCredit.toFixed(2)}`
                      : `Debit: -$${Math.abs(netDebitCredit).toFixed(2)}`}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    {totalContracts} contract{totalContracts !== 1 ? "s" : ""}
                  </Badge>
                </>
              )}
            </div>
          </>
        )}

        {/* Dates (always shown) */}
        <div className="grid grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="openedAt"
            render={({ field }) => (
              <FormItem>
                <FormLabel htmlFor="openedAt">Opened At</FormLabel>
                <FormControl>
                  <Input id="openedAt" type="datetime-local" disabled={isLoading} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="closedAt"
            render={({ field }) => (
              <FormItem>
                <FormLabel htmlFor="closedAt">Closed At</FormLabel>
                <FormControl>
                  <Input id="closedAt" type="datetime-local" disabled={isLoading} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel htmlFor="notes">Notes</FormLabel>
              <FormControl>
                <Textarea
                  id="notes"
                  placeholder="Trade rationale, observations..."
                  rows={3}
                  disabled={isLoading}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex gap-2">
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {tradeId ? "Update Trade" : "Save Trade"}
          </Button>
          <Button type="button" variant="outline" disabled={isLoading} onClick={() => router.back()}>
            Cancel
          </Button>
        </div>
      </form>
    </Form>
  );
}
