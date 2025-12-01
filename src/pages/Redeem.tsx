import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Coffee, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

type UIStatus = "available" | "issued" | "redeemed" | "expired" | null;

export default function Redeem() {
  const { toast } = useToast();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [voucherStatus, setVoucherStatus] = useState<{
    status: UIStatus;
    userName?: string | null;
    phoneLastFour?: string | null;
  }>({ status: null });

  // --- Check Voucher ---
  const handleCheck = async () => {
    if (!code.trim()) return;
    try {
      setLoading(true);
      const res = await fetch(`${SUPABASE_URL}/functions/v1/voucher-check`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ code: code.toUpperCase() }),
      });

      const data = await res.json();

      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Failed to check voucher");
      }

      setVoucherStatus({
        status: data.status as UIStatus,
        userName: data.userName,
        phoneLastFour: data.phoneLastFour,
      });
    } catch (e: any) {
      toast({
        title: "Error",
        description: e?.message ?? String(e),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // --- Redeem Voucher ---
  const handleRedeem = async () => {
    if (!code.trim()) return;
    try {
      setLoading(true);
      const res = await fetch(`${SUPABASE_URL}/functions/v1/voucher-redeem`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ code: code.toUpperCase() }),
      });

      const data = await res.json();

      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Redemption failed");
      }

      setVoucherStatus({ ...voucherStatus, status: "redeemed" });
      toast({
        title: "Voucher Redeemed",
        description: `Free coffee for ${data.userName ?? "customer"}!`,
      });
      setCode("");
    } catch (e: any) {
      toast({
        title: "Error",
        description: e?.message ?? String(e),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // --- UI Helpers ---
  const getStatusIcon = () => {
    switch (voucherStatus.status) {
      case "issued":
        return <CheckCircle className="w-8 h-8 text-green-600" />;
      case "redeemed":
        return <AlertCircle className="w-8 h-8 text-yellow-600" />;
      case "expired":
      case "available":
        return <XCircle className="w-8 h-8 text-red-600" />;
      default:
        return null;
    }
  };

  const getStatusMessage = () => {
    switch (voucherStatus.status) {
      case "issued":
        return "Valid voucher - Ready to redeem";
      case "redeemed":
        return "Already redeemed";
      case "expired":
        return "Voucher expired";
      case "available":
        return "Code not recognized or not yet issued";
      default:
        return "";
    }
  };

  // --- UI ---
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-2xl mx-auto py-8">
        <div className="text-center mb-8">
          <Coffee className="w-16 h-16 mx-auto mb-4 text-primary" />
          <h1 className="text-3xl font-bold mb-2">Barista Redemption</h1>
          <p className="text-muted-foreground">
            Enter voucher code to validate and redeem
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Voucher Code</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Input */}
            <div className="flex gap-2">
              <Input
                placeholder="Enter code..."
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === "Enter" && handleCheck()}
                className="text-lg font-mono"
              />
              <Button onClick={handleCheck} disabled={loading || !code.trim()}>
                {loading ? "Checking..." : "Check"}
              </Button>
            </div>

            {/* Results */}
            {voucherStatus.status && (
              <div className="space-y-4">
                <Alert>
                  <div className="flex items-center gap-3">
                    {getStatusIcon()}
                    <AlertDescription className="text-base font-medium">
                      {getStatusMessage()}
                    </AlertDescription>
                  </div>
                </Alert>

                {voucherStatus.status === "issued" && (
                  <>
                    <div className="bg-muted p-4 rounded-lg space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Customer:</span>
                        <span className="font-medium">
                          {voucherStatus.userName ?? "-"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Phone:</span>
                        <span className="font-medium">
                          ***-***-{voucherStatus.phoneLastFour ?? "----"}
                        </span>
                      </div>
                    </div>

                    <Button
                      onClick={handleRedeem}
                      disabled={loading}
                      className="w-full"
                      size="lg"
                    >
                      {loading ? "Redeeming..." : "Redeem Voucher"}
                    </Button>
                  </>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}