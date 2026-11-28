import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Mail, ArrowLeft } from "lucide-react";

type AuthMode = "login" | "signup" | "check-email";

const errorMessages: Record<string, string> = {
  invalid_token: "Link de verificação inválido.",
  expired_token: "Este link expirou. Por favor, regista-te novamente.",
  login_failed: "Falha ao iniciar sessão. Tenta novamente.",
  google_failed: "Falha ao iniciar sessão com Google. Tenta novamente.",
  verification_failed: "Falha na verificação do email. Tenta novamente.",
};

export default function AuthPage() {
  const [, navigate] = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const params = new URLSearchParams(window.location.search);
  const errorParam = params.get("error");

  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const { data: authConfig } = useQuery<{ googleEnabled: boolean }>({
    queryKey: ["/api/auth/config"],
  });
  const googleEnabled = authConfig?.googleEnabled ?? false;

  const signupMutation = useMutation({
    mutationFn: async (email: string) => {
      const res = await apiRequest("POST", "/api/auth/signup", { email });
      return res.json();
    },
    onSuccess: () => setMode("check-email"),
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const loginMutation = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const res = await apiRequest("POST", "/api/auth/login", { email, password });
      return res.json();
    },
    onSuccess: () => {
      window.location.href = "/";
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  // Redirect if already authenticated
  if (!authLoading && isAuthenticated) {
    navigate("/", { replace: true });
    return null;
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const errorBanner = errorParam && (
    <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md">
      {errorMessages[errorParam] || "Algo correu mal."}
    </div>
  );

 const googleLoginSection = googleEnabled && (
    <>
      <div className="relative my-4">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">Ou</span>
        </div>
      </div>
      <Button
        variant="outline"
        className="w-full"
        onClick={() => { window.location.href = "/api/login/google"; }}
      >
        <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
          {/* paths inalterados */}
        </svg>
        Continuar com Google
      </Button>
    </>
  );

  return (
    <div className="flex items-center justify-center min-h-[80vh] p-4">
      <Card className="w-full max-w-md">
        {mode === "check-email" ? (
          <>
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <Mail className="w-8 h-8 text-primary" />
              </div>
              <CardTitle className="font-serif text-2xl">Verifica o teu email</CardTitle>
              <CardDescription>
                Enviámos um link de verificação para <strong>{email}</strong>. Clica no link para criares a tua conta.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="ghost"
                className="w-full"
                onClick={() => { setMode("login"); setEmail(""); }}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar ao início de sessão
              </Button>
            </CardContent>
          </>
        ) : mode === "signup" ? (
          <>
            <CardHeader>
              <CardTitle className="font-serif text-2xl">Cria uma conta</CardTitle>
              <CardDescription>
                Introduz o teu email e enviaremos um link de verificação.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {errorBanner}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  signupMutation.mutate(email);
                }}
                className="space-y-4"
              >
                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="artista@exemplo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={signupMutation.isPending}
                >
                  {signupMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Enviar link de verificação
                </Button>
              </form>

              {googleLoginSection}

              <p className="text-center text-sm text-muted-foreground">
                Já tens conta?{" "}
                <button
                  type="button"
                  className="text-primary underline-offset-4 hover:underline"
                  onClick={() => setMode("login")}
                >
                  Iniciar sessão
                </button>
              </p>
            </CardContent>
          </>
        ) : (
          <>
            <CardHeader>
              <CardTitle className="font-serif text-2xl">Iniciar sessão</CardTitle>
              <CardDescription>
                Bem-vindo de volta à Alem Dart.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {errorBanner}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  loginMutation.mutate({ email, password });
                }}
                className="space-y-4"
              >
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="artista@exemplo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password">Palavra-passe</Label>
                  <Input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={loginMutation.isPending}
                >
                  {loginMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Iniciar sessão
                </Button>
              </form>

              {googleLoginSection}

              <p className="text-center text-sm text-muted-foreground">
                Não tens conta?{" "}
                <button
                  type="button"
                  className="text-primary underline-offset-4 hover:underline"
                  onClick={() => setMode("signup")}
                >
                  Registar
                </button>
              </p>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  );
}