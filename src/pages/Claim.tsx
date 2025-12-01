// src/pages/Claim.tsx
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Coffee } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

import PhoneInput, { isValidPhoneNumber } from "react-phone-number-input";
import "react-phone-number-input/style.css";

type Step = "form" | "otp" | "success";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
// const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

// Helper to check minimum age
function isAtLeastAge(dobStr: string, minYears: number): boolean {
  if (!dobStr) return false;
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return false;

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age >= minYears;
}

export default function Claim() {
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  const [step, setStep] = useState<Step>("form");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    dob: "",
    consent: false,
  });

  // Phone in E.164 format, e.g. "+351912345678"
  const [phone, setPhone] = useState<string>("");

  const [otpCode, setOtpCode] = useState("");
  const [voucherCode, setVoucherCode] = useState("");
  const [loading, setLoading] = useState(false);

  // resend cooldown
  const [resendCooldown, setResendCooldown] = useState(0);
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => setResendCooldown((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  // token from QR
  const token = searchParams.get("token");

  // challengeId from claim-start, used in claim-verify
  const challengeIdRef = useRef<string | null>(null);

  // formatted phone we actually sent (for display in OTP step)
  const displayPhoneRef = useRef<string>("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token) {
      toast({
        title: "Invalid Link",
        description: "QR token is missing or expired.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.consent) {
      toast({
        title: "Consent Required",
        description: "Please agree to receive SMS messages.",
        variant: "destructive",
      });
      return;
    }

    // Age validation: must be at least 12 years old
    if (!formData.dob) {
      toast({
        title: "Date of Birth Required",
        description: "Please enter your date of birth.",
        variant: "destructive",
      });
      return;
    }

    if (!isAtLeastAge(formData.dob, 12)) {
      toast({
        title: "Age Restriction",
        description: "You must be at least 12 years old to claim this voucher.",
        variant: "destructive",
      });
      return;
    }

    if (!phone || !isValidPhoneNumber(phone)) {
      toast({
        title: "Invalid Phone Number",
        description: "Please enter a valid phone number with country code.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      const res = await fetch(`${SUPABASE_URL}/functions/v1/claim-start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          // apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email || null,
          phone, // already E.164 from PhoneInput
          dob: formData.dob || null,
          consent: formData.consent,
          qrToken: token,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Failed to start claim");
      }

      challengeIdRef.current = data.challengeId as string;
      displayPhoneRef.current = data.maskedPhone ?? phone;

      setStep("otp");
      setResendCooldown(60);
      toast({
        title: "Code Sent",
        description: `We sent a verification code to ${
          data.maskedPhone ?? phone
        }`,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "string"
          ? err
          : "Unknown error";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otpCode.length !== 6) return;

    if (!challengeIdRef.current) {
      toast({
        title: "Missing challenge",
        description: "Please request a new code.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      const res = await fetch(`${SUPABASE_URL}/functions/v1/claim-verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          // apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({
          challengeId: challengeIdRef.current,
          otpCode,
          qrToken: token,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Verification failed");
      }

      setVoucherCode(data.voucherCode ?? "");
      setStep("success");
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "string"
          ? err
          : "Unknown error";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || loading) return;
    const fakeEvent = { preventDefault: () => {} } as unknown as React.FormEvent;
    await handleSubmit(fakeEvent);
  };

  // No token => invalid link
  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <Coffee className="w-12 h-12 mx-auto mb-4 text-primary" />
            <CardTitle>Invalid Link</CardTitle>
            <CardDescription>
              This claim link is invalid or has expired. Please scan the QR code
              again.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  // Success step
  if (step === "success") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <Coffee className="w-16 h-16 mx-auto mb-4 text-accent" />
            <CardTitle className="text-2xl">Enjoy Your Free Coffee!</CardTitle>
            <CardDescription>Check your SMS for the voucher code</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-6 bg-muted rounded-lg text-center">
              <p className="text-sm text-muted-foreground mb-2">Your Code</p>
              <p className="text-3xl font-bold tracking-wider">{voucherCode}</p>
            </div>
            <p className="text-sm text-muted-foreground text-center">
              Show this code to the barista at the counter. Valid for 30 days.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // OTP step
  if (step === "otp") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <Coffee className="w-12 h-12 mx-auto mb-4 text-primary" />
            <CardTitle>Enter Verification Code</CardTitle>
            <CardDescription>
              We sent a 6-digit code to{" "}
              {displayPhoneRef.current || "your phone"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex justify-center">
              <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode}>
                <InputOTPGroup>
                  <InputOTPSlot index={0} />
                  <InputOTPSlot index={1} />
                  <InputOTPSlot index={2} />
                  <InputOTPSlot index={3} />
                  <InputOTPSlot index={4} />
                  <InputOTPSlot index={5} />
                </InputOTPGroup>
              </InputOTP>
            </div>
            <Button
              onClick={handleVerifyOtp}
              disabled={otpCode.length !== 6 || loading}
              className="w-full"
            >
              {loading ? "Verifying..." : "Verify & Claim"}
            </Button>
            <Button
              variant="ghost"
              className="w-full"
              onClick={handleResend}
              disabled={loading || resendCooldown > 0}
            >
              {resendCooldown > 0
                ? `Resend in ${resendCooldown}s`
                : "Resend Code"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Initial form
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <Coffee className="w-12 h-12 mx-auto mb-4 text-primary" />
          <CardTitle>Claim Your Free Coffee</CardTitle>
          <CardDescription>
            Fill in your details to receive your voucher code via SMS
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
              />
            </div>

            {/* Phone number with country dropdown (react-phone-number-input) */}
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <div
                className="flex h-10 w-full items-center rounded-md border border-input bg-background px-3 py-2
                           focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2
                           transition-all"
              >
                <PhoneInput
                  id="phone"
                  defaultCountry="PT" // preselect Portugal
                  international      // show +351 etc
                  value={phone}
                  onChange={(value) => setPhone(value || "")}
                  className="flex-1 text-sm outline-none border-none focus:outline-none
                             [&_.PhoneInputInput]:w-full
                             [&_.PhoneInputInput]:bg-transparent
                             [&_.PhoneInputInput]:text-foreground"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Please enter a valid phone number including country code.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dob">Date of Birth</Label>
              <Input
                id="dob"
                type="date"
                value={formData.dob}
                onChange={(e) =>
                  setFormData({ ...formData, dob: e.target.value })
                }
                required
              />
              <p className="text-xs text-muted-foreground">
                You must be at least 12 years old to claim this voucher.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="consent"
                checked={formData.consent}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, consent: checked as boolean })
                }
              />
              <Label htmlFor="consent" className="text-sm">
                I agree to receive SMS messages from this cafe
              </Label>
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Sending..." : "Send Verification Code"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
