import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MessageSquare, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

export default function Broadcast() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [audience, setAudience] = useState("all");
  const [customMonth, setCustomMonth] = useState("");
  const [customDay, setCustomDay] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (!message.trim()) {
      toast({
        title: "Message Required",
        description: "Please enter a message to send.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    // TODO: API call to /api/broadcast
    setTimeout(() => {
      setLoading(false);
      toast({
        title: "Broadcast Sent",
        description: `Message sent to ${audience === "all" ? "all users" : "filtered audience"}`,
      });
      setMessage("");
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-3xl mx-auto py-8">
        <Button variant="ghost" onClick={() => navigate("/admin")} className="mb-6">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>

        <div className="text-center mb-8">
          <MessageSquare className="w-16 h-16 mx-auto mb-4 text-primary" />
          <h1 className="text-3xl font-bold mb-2">SMS Broadcast</h1>
          <p className="text-muted-foreground">Send targeted messages to your customers</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Compose Message</CardTitle>
            <CardDescription>
              Messages will only be sent to users who have consented and haven't opted out
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="audience">Audience</Label>
              <Select value={audience} onValueChange={setAudience}>
                <SelectTrigger id="audience">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Users</SelectItem>
                  <SelectItem value="birthday_today">Birthday Today</SelectItem>
                  <SelectItem value="birthday_next_7">Birthday Next 7 Days</SelectItem>
                  <SelectItem value="custom">Custom Date</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {audience === "custom" && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="month">Month</Label>
                  <Input
                    id="month"
                    type="number"
                    min="1"
                    max="12"
                    placeholder="MM"
                    value={customMonth}
                    onChange={(e) => setCustomMonth(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="day">Day</Label>
                  <Input
                    id="day"
                    type="number"
                    min="1"
                    max="31"
                    placeholder="DD"
                    value={customDay}
                    onChange={(e) => setCustomDay(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                placeholder="Enter your message here..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={6}
                maxLength={160}
              />
              <p className="text-sm text-muted-foreground text-right">
                {message.length}/160 characters
              </p>
            </div>

            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm font-medium mb-2">Preview:</p>
              <p className="text-sm">{message || "Your message will appear here..."}</p>
            </div>

            <Button onClick={handleSend} disabled={loading || !message.trim()} className="w-full" size="lg">
              {loading ? "Sending..." : "Send Broadcast"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
