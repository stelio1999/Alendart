import { useState } from "react";
import { Link } from "wouter";
import { Send, Check, Loader2 } from "lucide-react";
import { SiInstagram, SiX, SiFacebook, SiYoutube } from "react-icons/si";
import { Vernis9Logo } from "@/components/vernis9-logo";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const navLinks = [
  { title: "Galeria", url: "/gallery" },
  { title: "Loja", url: "/store" },
  { title: "Exposições", url: "/exhibitions" },
  { title: "Artistas", url: "/artists" },
  { title: "Blog", url: "/blog" },
];

const artistLinks = [
  { title: "Juntar-se como Artista", url: "/auth" },
  { title: "Painel do Artista", url: "/dashboard" },
];

const socialLinks = [
  { icon: SiInstagram, label: "Instagram", url: "#" },
  { icon: SiX, label: "X / Twitter", url: "#" },
  { icon: SiFacebook, label: "Facebook", url: "#" },
  { icon: SiYoutube, label: "YouTube", url: "#" },
];

export function Footer() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
  const { toast } = useToast();

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast({ title: "Email inválido", description: "Por favor, introduza um endereço de email válido.", variant: "destructive" });
      return;
    }
    setStatus("loading");
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Erro", description: data.error, variant: "destructive" });
        setStatus("idle");
        return;
      }
      toast({ title: data.alreadySubscribed ? "Já está subscrito" : "Subscrito!", description: data.message });
      setStatus("success");
      setEmail("");
      setTimeout(() => setStatus("idle"), 3000);
    } catch {
      toast({ title: "Erro", description: "Algo correu mal. Por favor, tente novamente.", variant: "destructive" });
      setStatus("idle");
    }
  };
  const year = new Date().getFullYear();

  return (
    <footer className="border-t bg-muted/40">
      {/* Main footer grid */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand + tagline + social */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center">
              <Vernis9Logo height={32} />
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Descubra. Coleccione. Crie.
              <br />
              Uma galeria virtual que liga artistas e coleccionadores em todo o mundo.
            </p>
            <div className="flex items-center gap-3">
              {socialLinks.map(({ icon: Icon, label, url }) => (
                <a
                  key={label}
                  href={url}
                  aria-label={label}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Column 2: Navigation */}
          <div>
            <h3 className="font-serif font-semibold text-sm mb-4">Explorar</h3>
            <ul className="space-y-2.5">
              {navLinks.map((link) => (
                <li key={link.url}>
                  <Link
                    href={link.url}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: For Artists */}
          <div>
            <h3 className="font-serif font-semibold text-sm mb-4">
              Para Artistas
            </h3>
            <ul className="space-y-2.5">
              {artistLinks.map((link) => (
                <li key={link.url}>
                  <Link
                    href={link.url}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Newsletter */}
          <div>
            <h3 className="font-serif font-semibold text-sm mb-4">
              Mantenha-se Actualizado
            </h3>
            <p className="text-sm text-muted-foreground mb-3">
              Receba notificações sobre novas exposições e artistas em destaque.
            </p>
            <form onSubmit={handleSubscribe} className="flex gap-2">
              <Input
                type="email"
                placeholder="o.seu@email.com"
                className="h-9 text-sm"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={status === "loading"}
              />
              <Button type="submit" size="sm" className="shrink-0" disabled={status === "loading" || status === "success"}>
                {status === "loading" ? <Loader2 className="w-4 h-4 animate-spin" /> : status === "success" ? <Check className="w-4 h-4" /> : <Send className="w-4 h-4" />}
              </Button>
            </form>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <p>&copy; {year} Alem Dart. Todos os direitos reservados.</p>
          <div className="flex items-center gap-4">
            <Link
              href="/privacy"
              className="hover:text-foreground transition-colors"
            >
              Política de Privacidade
            </Link>
            <Link
              href="/terms"
              className="hover:text-foreground transition-colors"
            >
              Termos de Serviço
            </Link>
            <Link
              href="/changelog"
              className="hover:text-foreground transition-colors"
            >
              Registo de Alterações
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}