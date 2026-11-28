import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Mail } from "lucide-react";
import type { ArtworkWithArtist } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface EnquiryDialogProps {
  artwork: ArtworkWithArtist;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EnquiryDialog({ artwork, open, onOpenChange }: EnquiryDialogProps) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [prevOpen, setPrevOpen] = useState(open);

  // Reset the form each time the dialog opens for a (possibly different) artwork.
  // Adjusting state during render (rather than in an effect) avoids the extra
  // commit a `useEffect` would cost — see https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setName("");
      setEmail("");
      setMessage(`Olá ${artwork.artist.name}, tenho interesse em "${artwork.title}". Pode informar o preço e a disponibilidade?`);
    }
  }

  const enquiryMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/artworks/${artwork.id}/enquire`, { name, email, message });
    },
    onSuccess: () => {
      toast({
        title: "Consulta enviada",
        description: `A sua mensagem sobre "${artwork.title}" foi enviada para ${artwork.artist.name}.`,
      });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Não foi possível enviar a consulta",
        description: error.message || "Por favor, tente novamente mais tarde.",
        variant: "destructive",
      });
    },
  });

  const canSubmit = name.trim() && email.trim() && message.trim() && !enquiryMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="font-serif">Consultar sobre esta obra</DialogTitle>
          <DialogDescription>
            Envie uma mensagem a {artwork.artist.name} sobre "{artwork.title}". O artista responderá directamente ao seu email.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (canSubmit) enquiryMutation.mutate();
          }}
          className="grid gap-4"
        >
          <div className="grid gap-2">
            <Label htmlFor="enquiry-name">O seu nome</Label>
            <Input
              id="enquiry-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Maria Santos"
              required
              data-testid="input-enquiry-name"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="enquiry-email">O seu email</Label>
            <Input
              id="enquiry-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="maria@exemplo.com"
              required
              data-testid="input-enquiry-email"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="enquiry-message">Mensagem</Label>
            <Textarea
              id="enquiry-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              required
              data-testid="input-enquiry-message"
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={!canSubmit} data-testid="button-send-enquiry">
              <Mail className="h-4 w-4 mr-2" />
              {enquiryMutation.isPending ? "A enviar…" : "Enviar consulta"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}