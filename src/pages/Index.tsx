import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Coffee, QrCode, Smartphone, Gift } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <Coffee className="w-20 h-20 mx-auto mb-6 text-primary" />
          <h1 className="text-5xl font-bold mb-4">Welcome to Cafe Rewards</h1>
          <p className="text-xl text-muted-foreground">
            Scan, claim, and enjoy your free coffee
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto mb-12">
          <Card>
            <CardHeader>
              <QrCode className="w-12 h-12 mb-2 text-primary" />
              <CardTitle>Scan QR Code</CardTitle>
              <CardDescription>
                Find the QR code at our cafe to start your claim
              </CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <Smartphone className="w-12 h-12 mb-2 text-accent" />
              <CardTitle>Get Your Code</CardTitle>
              <CardDescription>
                Enter your details and receive a voucher via SMS
              </CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <Gift className="w-12 h-12 mb-2 text-primary" />
              <CardTitle>Enjoy Free Coffee</CardTitle>
              <CardDescription>
                Show your code to the barista and enjoy!
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        <div className="text-center space-y-4">
          <div className="flex gap-4 justify-center flex-wrap">
            <Button size="lg" onClick={() => navigate("/claim?token=sample")}>
              Try Demo Claim
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate("/redeem")}>
              Barista Redeem
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate("/admin")}>
              Admin Dashboard
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
