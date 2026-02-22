"use client";

import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { Label } from "@/components/ui/label";
import type { OptionLeg } from "@/types";

export type { OptionLeg };

export interface StockFields {
  side: string;
  entry: string;
  stop: string;
  target: string;
  size: string;
}

interface TradeSetupPanelProps {
  symbol: string;
  tradeType: "stock" | "options";
  stockFields: StockFields;
  onStockFieldChange: (field: keyof StockFields, value: string) => void;
  optionLegs: OptionLeg[];
  onOptionLegsChange: (legs: OptionLeg[]) => void;
  optionStrategy: string;
  onOptionStrategyChange: (strategy: string) => void;
  onLogTrade: () => void;
}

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
    case "vertical-call":
      return [buyCall(), sellCall()];
    case "vertical-put":
      return [buyPut(), sellPut()];
    case "straddle":
      return [buyCall(), buyPut()];
    case "strangle":
      return [buyCall(), buyPut()];
    case "iron-condor":
      return [buyPut(), sellPut(), sellCall(), buyCall()];
    case "butterfly":
      return [buyCall(), sellCall(), sellCall(), buyCall()];
    case "calendar":
      return [sellCall(), buyCall()];
    default:
      return [makeNewLeg()];
  }
}

export function TradeSetupPanel({
  symbol,
  tradeType,
  stockFields,
  onStockFieldChange,
  optionLegs,
  onOptionLegsChange,
  optionStrategy,
  onOptionStrategyChange,
  onLogTrade,
}: TradeSetupPanelProps) {
  const router = useRouter();

  // --- Stock mode calculations ---
  const rrRatio = (() => {
    const entry = parseFloat(stockFields.entry);
    const stop = parseFloat(stockFields.stop);
    const target = parseFloat(stockFields.target);
    if (!entry || !stop || !target || entry === stop) return null;
    const rr = Math.abs((target - entry) / (entry - stop));
    return isNaN(rr) || !isFinite(rr) ? null : rr;
  })();

  const potentialPnL = (() => {
    const entry = parseFloat(stockFields.entry);
    const target = parseFloat(stockFields.target);
    const size = parseFloat(stockFields.size);
    if (!entry || !target || !size) return null;
    return stockFields.side === "long"
      ? (target - entry) * size
      : (entry - target) * size;
  })();

  // --- Options mode calculations ---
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

  // --- Options leg helpers ---
  function updateLeg(id: string, field: keyof OptionLeg, value: string) {
    onOptionLegsChange(
      optionLegs.map((leg) => (leg.id === id ? { ...leg, [field]: value } : leg))
    );
  }

  function removeLeg(id: string) {
    onOptionLegsChange(optionLegs.filter((leg) => leg.id !== id));
  }

  function addLeg() {
    onOptionLegsChange([...optionLegs, makeNewLeg()]);
  }

  function handleStrategyChange(strategy: string) {
    onOptionStrategyChange(strategy);
    if (strategy !== "custom") {
      onOptionLegsChange(applyPreset(strategy));
    }
  }

  return (
    <Card>
      {/* <CardHeader className="pb-1">
        <CardTitle className="text-sm font-medium">
          Trade Setup — {symbol}
        </CardTitle>
      </CardHeader> */}
      <CardContent className="space-y-2">
        {tradeType === "stock" ? (
          <>
            {/* Stock fields grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Side</Label>
                <Select
                  value={stockFields.side}
                  onValueChange={(v) => onStockFieldChange("side", v)}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="long">Long</SelectItem>
                    <SelectItem value="short">Short</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Entry Price</Label>
                <Input
                  type="number"
                  step="any"
                  placeholder="0.00"
                  className="h-8 text-xs"
                  value={stockFields.entry}
                  onChange={(e) => onStockFieldChange("entry", e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Stop Loss</Label>
                <Input
                  type="number"
                  step="any"
                  placeholder="0.00"
                  className="h-8 text-xs"
                  value={stockFields.stop}
                  onChange={(e) => onStockFieldChange("stop", e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Take Profit</Label>
                <Input
                  type="number"
                  step="any"
                  placeholder="0.00"
                  className="h-8 text-xs"
                  value={stockFields.target}
                  onChange={(e) => onStockFieldChange("target", e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Size (shares)</Label>
                <Input
                  type="number"
                  step="any"
                  placeholder="100"
                  className="h-8 text-xs"
                  value={stockFields.size}
                  onChange={(e) => onStockFieldChange("size", e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">R:R / P&L</Label>
                <div className="flex flex-col gap-1 pt-1">
                  <Badge variant="outline" className="text-xs w-fit">
                    {rrRatio != null ? `${rrRatio.toFixed(2)}:1` : "—"}
                  </Badge>
                  {potentialPnL != null && (
                    <span
                      className={`text-xs font-medium ${
                        potentialPnL >= 0
                          ? "text-green-600 dark:text-green-400"
                          : "text-red-500"
                      }`}
                    >
                      {potentialPnL >= 0 ? "+" : ""}$
                      {potentialPnL.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Strategy preset selector */}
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

            {/* Multi-leg table */}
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
                      <TableCell className="text-xs text-muted-foreground">
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={leg.action}
                          onValueChange={(v) => updateLeg(leg.id, "action", v)}
                        >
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
                        <Select
                          value={leg.type}
                          onValueChange={(v) => updateLeg(leg.id, "type", v)}
                        >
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
                          onChange={(e) =>
                            updateLeg(leg.id, "strike", e.target.value)
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="date"
                          className="h-7 text-xs w-32"
                          value={leg.expiry}
                          onChange={(e) =>
                            updateLeg(leg.id, "expiry", e.target.value)
                          }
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
                          onChange={(e) =>
                            updateLeg(leg.id, "quantity", e.target.value)
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="any"
                          placeholder="2.50"
                          className="h-7 text-xs w-24"
                          value={leg.premium}
                          onChange={(e) =>
                            updateLeg(leg.id, "premium", e.target.value)
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Button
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

            {/* Add leg + aggregate stats */}
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={addLeg} className="h-7 text-xs">
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Leg
              </Button>
              {optionLegs.length > 0 && (
                <>
                  <Badge
                    variant={netDebitCredit >= 0 ? "default" : "outline"}
                    className="text-xs"
                  >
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

        {/* Action buttons */}
        <div className="flex gap-2 justify-end pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push("/dashboard")}
          >
            Cancel
          </Button>
          <Button size="sm" onClick={onLogTrade} disabled={!symbol}>
            Log Trade →
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
