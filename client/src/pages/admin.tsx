import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, Shield, Trash2, Users, Palette, Image, Calendar, BookOpen, Settings, Mail, Download, Share2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { GALLERY_TEMPLATES } from "@/lib/gallery-templates";
import { formatArtworkPrice } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type AdminUser = {
  id: string;
  email: string | null;
  role: string;
  approvalStatus: string;
  firstName: string | null;
  lastName: string | null;
  emailVerified: boolean | null;
  createdAt: string | null;
};

type AdminArtist = {
  id: string;
  userId: string | null;
  name: string;
  email: string | null;
  specialization: string | null;
  country: string | null;
};

type AdminArtwork = {
  id: string;
  title: string;
  medium: string;
  price: string;
  isForSale: boolean;
  artist: { id: string; name: string };
};

type AdminExhibition = {
  id: string;
  title: string;
  description: string;
  isActive: boolean;
  createdAt: string;
};

type AdminBlogPost = {
  id: string;
  title: string;
  isPublished: boolean;
  createdAt: string;
  artist: { id: string; name: string };
};

async function apiFetch(url: string, options?: RequestInit) {
  const res = await fetch(url, { credentials: "include", ...options });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error || body.message || res.statusText);
  }
  if (res.status === 204) return null;
  return res.json();
}

export default function AdminPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: users = [], isLoading: usersLoading } = useQuery<AdminUser[]>({
    queryKey: ["/api/admin/users"],
    queryFn: () => apiFetch("/api/admin/users"),
    enabled: user?.role === "admin",
  });

  const { data: adminArtists = [], isLoading: artistsLoading } = useQuery<AdminArtist[]>({
    queryKey: ["/api/admin/artists"],
    queryFn: () => apiFetch("/api/admin/artists"),
    enabled: user?.role === "admin",
  });

  const { data: adminArtworks = [], isLoading: artworksLoading } = useQuery<AdminArtwork[]>({
    queryKey: ["/api/admin/artworks"],
    queryFn: () => apiFetch("/api/admin/artworks"),
    enabled: user?.role === "admin",
  });

  const { data: adminExhibitions = [], isLoading: exhibitionsLoading } = useQuery<AdminExhibition[]>({
    queryKey: ["/api/admin/exhibitions"],
    queryFn: () => apiFetch("/api/admin/exhibitions"),
    enabled: user?.role === "admin",
  });

  const { data: adminBlogPosts = [], isLoading: blogLoading } = useQuery<AdminBlogPost[]>({
    queryKey: ["/api/admin/blog"],
    queryFn: () => apiFetch("/api/admin/blog"),
    enabled: user?.role === "admin",
  });

  const { data: siteSettings } = useQuery<{ galleryTemplate: string }>({
    queryKey: ["/api/site-settings"],
    queryFn: () => apiFetch("/api/site-settings"),
    enabled: user?.role === "admin",
  });

  const { data: subscribers = [] } = useQuery<{ id: number; email: string; subscribedAt: string; unsubscribedAt: string | null }[]>({
    queryKey: ["/api/newsletter/subscribers"],
    queryFn: () => apiFetch("/api/newsletter/subscribers"),
    enabled: user?.role === "admin",
    staleTime: 0,
  });

  const [exportFields, setExportFields] = useState({ email: true, subscribedAt: false });
  const [subscriberPage, setSubscriberPage] = useState(0);
  const subscribersPerPage = 20;
  const totalPages = Math.ceil(subscribers.length / subscribersPerPage);
  const paginatedSubscribers = subscribers.slice(subscriberPage * subscribersPerPage, (subscriberPage + 1) * subscribersPerPage);

  const deleteSubscriberMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/newsletter/subscribers/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.resetQueries({ queryKey: ["/api/newsletter/subscribers"] });
      toast({ title: "Subscritor eliminado" });
    },
  });

  const exportCsv = () => {
    const headers: string[] = [];
    if (exportFields.email) headers.push("email");
    if (exportFields.subscribedAt) headers.push("subscribed_at");
    const rows = subscribers
      .filter((s) => !s.unsubscribedAt)
      .map((s) => {
        const cols: string[] = [];
        if (exportFields.email) cols.push(s.email);
        if (exportFields.subscribedAt) cols.push(new Date(s.subscribedAt).toISOString());
        return cols.join(",");
      });
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateSettingsMutation = useMutation({
    mutationFn: (data: { galleryTemplate: string }) =>
      apiFetch("/api/admin/site-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/site-settings"] });
      toast({ title: "Modelo do museu actualizado" });
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) =>
      apiFetch(`/api/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "Papel actualizado" });
    },
    onError: (err: Error) => {
      toast({ title: "Falha ao actualizar o papel", description: err.message, variant: "destructive" });
    },
  });

  const updateApprovalMutation = useMutation({
    mutationFn: ({ userId, status }: { userId: string; status: "approved" | "rejected" }) =>
      apiFetch(`/api/admin/users/${userId}/approval`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }),
    onSuccess: (_data, { status }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/artists"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artists"] });
      toast({ title: status === "approved" ? "Utilizador aprovado" : "Utilizador rejeitado" });
    },
    onError: (err: Error) => {
      toast({ title: "Falha ao actualizar o estado de aprovação", description: err.message, variant: "destructive" });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/admin/users/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/artists"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/artworks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artists"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artworks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/gallery/hallway"] });
      toast({ title: "Utilizador eliminado" });
    },
    onError: (err: Error) => {
      toast({ title: "Falha ao eliminar o utilizador", description: err.message, variant: "destructive" });
    },
  });

  const deleteArtistMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/admin/artists/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/artists"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/artworks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artists"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artworks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/gallery/hallway"] });
      toast({ title: "Artista eliminado" });
    },
    onError: (err: Error) => {
      toast({ title: "Falha ao eliminar o artista", description: err.message, variant: "destructive" });
    },
  });

  const deleteArtworkMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/admin/artworks/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/artworks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artworks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artists"] });
      queryClient.invalidateQueries({ queryKey: ["/api/gallery/hallway"] });
      toast({ title: "Obra eliminada" });
    },
    onError: (err: Error) => {
      toast({ title: "Falha ao eliminar a obra", description: err.message, variant: "destructive" });
    },
  });

  const deleteExhibitionMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/admin/exhibitions/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/exhibitions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/exhibitions"] });
      toast({ title: "Exposição eliminada" });
    },
    onError: (err: Error) => {
      toast({ title: "Falha ao eliminar a exposição", description: err.message, variant: "destructive" });
    },
  });

  const deleteBlogPostMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/admin/blog/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/blog"] });
      queryClient.invalidateQueries({ queryKey: ["/api/blog"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artists"] });
      toast({ title: "Artigo do blog eliminado" });
    },
    onError: (err: Error) => {
      toast({ title: "Falha ao eliminar o artigo do blog", description: err.message, variant: "destructive" });
    },
  });

   if (authLoading) {
    return <div className="p-8 text-center text-muted-foreground">A carregar...</div>;
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <AlertTriangle className="w-12 h-12 text-destructive" />
        <h1 className="text-2xl font-serif font-bold">Acesso Negado</h1>
        <p className="text-muted-foreground">Precisas de privilégios de administrador para aceder a esta página.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="flex items-center gap-3 mb-6">
        <Shield className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-3xl font-serif font-bold">Painel de Administração</h1>
          <p className="text-muted-foreground">Gere utilizadores, artistas, obras e exposições</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Utilizadores</CardDescription>
            <CardTitle className="text-2xl">{users.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Artistas</CardDescription>
            <CardTitle className="text-2xl">{adminArtists.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Obras</CardDescription>
            <CardTitle className="text-2xl">{adminArtworks.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Exposições</CardDescription>
            <CardTitle className="text-2xl">{adminExhibitions.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Artigos do Blog</CardDescription>
            <CardTitle className="text-2xl">{adminBlogPosts.length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Tabs defaultValue="users">
        <TabsList className="mb-4">
          <TabsTrigger value="users"><Users className="w-4 h-4 mr-2" />Utilizadores</TabsTrigger>
          <TabsTrigger value="artists"><Palette className="w-4 h-4 mr-2" />Artistas</TabsTrigger>
          <TabsTrigger value="artworks"><Image className="w-4 h-4 mr-2" />Obras</TabsTrigger>
          <TabsTrigger value="exhibitions"><Calendar className="w-4 h-4 mr-2" />Exposições</TabsTrigger>
          <TabsTrigger value="blog"><BookOpen className="w-4 h-4 mr-2" />Blog</TabsTrigger>
          <TabsTrigger value="newsletter"><Mail className="w-4 h-4 mr-2" />Newsletter</TabsTrigger>
          <TabsTrigger value="shares"><Share2 className="w-4 h-4 mr-2" />Partilhas</TabsTrigger>
          <TabsTrigger value="settings"><Settings className="w-4 h-4 mr-2" />Definições</TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <Card>
            <CardHeader>
              <CardTitle>Gestão de Utilizadores</CardTitle>
              <CardDescription>Ver e gerir os papéis dos utilizadores</CardDescription>
            </CardHeader>
            <CardContent>
              {usersLoading ? (
                <p className="text-muted-foreground">A carregar utilizadores...</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Email</TableHead>
                      <TableHead>Nome</TableHead>
                      <TableHead>Papel</TableHead>
                      <TableHead>Aprovação</TableHead>
                      <TableHead>Verificado</TableHead>
                      <TableHead>Criado</TableHead>
                      <TableHead>Acções</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell className="font-mono text-sm">{u.email || "—"}</TableCell>
                        <TableCell>{[u.firstName, u.lastName].filter(Boolean).join(" ") || "—"}</TableCell>
                        <TableCell>
                          <Select
                            value={u.role}
                            onValueChange={(role) => updateRoleMutation.mutate({ userId: u.id, role })}
                            disabled={u.id === user.id}
                          >
                            <SelectTrigger className="w-28">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="user">utilizador</SelectItem>
                              <SelectItem value="curator">curador</SelectItem>
                              <SelectItem value="admin">administrador</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Badge
                              variant={
                                u.approvalStatus === "approved"
                                  ? "default"
                                  : u.approvalStatus === "rejected"
                                    ? "destructive"
                                    : "secondary"
                              }
                            >
                              {u.approvalStatus}
                            </Badge>
                            {u.approvalStatus !== "approved" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateApprovalMutation.mutate({ userId: u.id, status: "approved" })}
                              >
                                Aprovar
                              </Button>
                            )}
                            {u.approvalStatus !== "rejected" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateApprovalMutation.mutate({ userId: u.id, status: "rejected" })}
                              >
                                Rejeitar
                              </Button>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={u.emailVerified ? "default" : "secondary"}>
                            {u.emailVerified ? "Sim" : "Não"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                        </TableCell>
                        <TableCell>
                          {u.id !== user.id && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="destructive" size="sm">
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Eliminar Utilizador</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Isto irá eliminar permanentemente {u.email || "este utilizador"} e o seu perfil de artista, obras, artigos do blog e todos os dados relacionados.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => deleteUserMutation.mutate(u.id)}>
                                    Eliminar
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="artists">
          <Card>
            <CardHeader>
              <CardTitle>Gestão de Artistas</CardTitle>
              <CardDescription>Ver e gerir perfis de artistas</CardDescription>
            </CardHeader>
            <CardContent>
              {artistsLoading ? (
                <p className="text-muted-foreground">A carregar artistas...</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Especialização</TableHead>
                      <TableHead>País</TableHead>
                      <TableHead className="w-16">Acções</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {adminArtists.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell className="font-medium">{a.name}</TableCell>
                        <TableCell className="text-sm">{a.email || "—"}</TableCell>
                        <TableCell>{a.specialization || "—"}</TableCell>
                        <TableCell>{a.country || "—"}</TableCell>
                        <TableCell>
                          <DeleteButton
                            onConfirm={() => deleteArtistMutation.mutate(a.id)}
                            description={`Isto irá eliminar permanentemente "${a.name}" e todas as suas obras, artigos do blog e dados relacionados.`}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="artworks">
          <Card>
            <CardHeader>
              <CardTitle>Gestão de Obras</CardTitle>
              <CardDescription>Ver e gerir todas as obras</CardDescription>
            </CardHeader>
            <CardContent>
              {artworksLoading ? (
                <p className="text-muted-foreground">A carregar obras...</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Título</TableHead>
                      <TableHead>Artista</TableHead>
                      <TableHead>Técnica</TableHead>
                      <TableHead>Preço</TableHead>
                      <TableHead>À Venda</TableHead>
                      <TableHead className="w-16">Acções</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {adminArtworks.map((aw) => (
                      <TableRow key={aw.id}>
                        <TableCell className="font-medium">{aw.title}</TableCell>
                        <TableCell>{aw.artist.name}</TableCell>
                        <TableCell>{aw.medium}</TableCell>
                        <TableCell>{formatArtworkPrice(aw)}</TableCell>
                        <TableCell>
                          <Badge variant={aw.isForSale ? "default" : "secondary"}>
                            {aw.isForSale ? "Sim" : "Não"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <DeleteButton
                            onConfirm={() => deleteArtworkMutation.mutate(aw.id)}
                            description={`Isto irá eliminar permanentemente "${aw.title}" e todos os leilões, licitações e encomendas associados.`}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="exhibitions">
          <Card>
            <CardHeader>
              <CardTitle>Gestão de Exposições</CardTitle>
              <CardDescription>Ver e gerir exposições</CardDescription>
            </CardHeader>
            <CardContent>
              {exhibitionsLoading ? (
                <p className="text-muted-foreground">A carregar exposições...</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Título</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Criada</TableHead>
                      <TableHead className="w-16">Acções</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {adminExhibitions.map((ex) => (
                      <TableRow key={ex.id}>
                        <TableCell className="font-medium">{ex.title}</TableCell>
                        <TableCell>
                          <Badge variant={ex.isActive ? "default" : "secondary"}>
                            {ex.isActive ? "Activa" : "Inactiva"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(ex.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <DeleteButton
                            onConfirm={() => deleteExhibitionMutation.mutate(ex.id)}
                            description={`Isto irá eliminar permanentemente "${ex.title}" e remover todas as associações de obras.`}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="blog">
          <Card>
            <CardHeader>
              <CardTitle>Gestão do Blog</CardTitle>
              <CardDescription>Ver e gerir artigos do blog</CardDescription>
            </CardHeader>
            <CardContent>
              {blogLoading ? (
                <p className="text-muted-foreground">A carregar artigos do blog...</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Título</TableHead>
                      <TableHead>Autor</TableHead>
                      <TableHead>Publicado</TableHead>
                      <TableHead>Criado</TableHead>
                      <TableHead className="w-16">Acções</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {adminBlogPosts.map((bp) => (
                      <TableRow key={bp.id}>
                        <TableCell className="font-medium">{bp.title}</TableCell>
                        <TableCell>{bp.artist.name}</TableCell>
                        <TableCell>
                          <Badge variant={bp.isPublished ? "default" : "secondary"}>
                            {bp.isPublished ? "Sim" : "Rascunho"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(bp.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <DeleteButton
                            onConfirm={() => deleteBlogPostMutation.mutate(bp.id)}
                            description={`Isto irá eliminar permanentemente o artigo do blog "${bp.title}".`}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="newsletter">
          <Card>
            <CardHeader>
              <CardTitle>Subscritores da Newsletter</CardTitle>
              <CardDescription>{subscribers.filter((s) => !s.unsubscribedAt).length} subscritores activos</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-6">
                <span className="text-sm font-medium">Campos de exportação:</span>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={exportFields.email} onCheckedChange={(c) => setExportFields((f) => ({ ...f, email: !!c }))} />
                  Email
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={exportFields.subscribedAt} onCheckedChange={(c) => setExportFields((f) => ({ ...f, subscribedAt: !!c }))} />
                  Data de Subscrição
                </label>
                <Button size="sm" onClick={exportCsv} disabled={!exportFields.email && !exportFields.subscribedAt}>
                  <Download className="w-4 h-4 mr-2" />
                  Exportar CSV
                </Button>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Subscrito</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="w-16"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedSubscribers.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>{s.email}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{new Date(s.subscribedAt).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Badge variant={s.unsubscribedAt ? "secondary" : "default"}>
                          {s.unsubscribedAt ? "Cancelado" : "Activo"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => deleteSubscriberMutation.mutate(s.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {subscribers.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                        Ainda sem subscritores
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4">
                  <span className="text-sm text-muted-foreground">
                    A mostrar {subscriberPage * subscribersPerPage + 1}–{Math.min((subscriberPage + 1) * subscribersPerPage, subscribers.length)} de {subscribers.length}
                  </span>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" disabled={subscriberPage === 0} onClick={() => setSubscriberPage((p) => p - 1)}>
                      Anterior
                    </Button>
                    <Button variant="outline" size="sm" disabled={subscriberPage >= totalPages - 1} onClick={() => setSubscriberPage((p) => p + 1)}>
                      Seguinte
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="shares">
          <ShareAnalyticsPanel />
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>Modelo do Museu</CardTitle>
              <CardDescription>Escolhe o estilo visual de todo o museu virtual — corredor, salas de artistas e galerias curadas.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {Object.values(GALLERY_TEMPLATES).map((t) => {
                  const isSelected = siteSettings?.galleryTemplate === t.id;
                  const toHex = (n: number) => "#" + n.toString(16).padStart(6, "0");
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateSettingsMutation.mutate({ galleryTemplate: t.id })}
                      className={`relative rounded-lg border-2 p-4 text-left transition-all hover:shadow-md ${
                        isSelected ? "border-primary ring-2 ring-primary/20" : "border-border hover:border-primary/50"
                      }`}
                    >
                      <div className="flex flex-col gap-2">
                        <div className="h-16 rounded-md overflow-hidden flex flex-col" style={{ background: toHex(t.backgroundColor) }}>
                          <div className="flex-1 mx-1 mt-1 rounded-t-sm" style={{ background: toHex(t.wallColor) }} />
                          <div className="h-4 mx-1 rounded-b-sm" style={{ background: toHex(t.floorColor) }} />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{t.name}</p>
                          <p className="text-xs text-muted-foreground line-clamp-2">{t.description}</p>
                        </div>
                        {isSelected && <Badge className="absolute top-2 right-2">Activo</Badge>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

type ShareStats = {
  sinceDays: number;
  totalsByPlatform: { platform: string; count: number }[];
  topItems: { itemType: string; itemId: string; count: number }[];
};

function ShareAnalyticsPanel() {
  const { data, isLoading } = useQuery<ShareStats>({
    queryKey: ["/api/admin/share-events/stats?days=30"],
  });

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Partilhas por plataforma</CardTitle>
          <CardDescription>Últimos {data?.sinceDays ?? 30} dias</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">A carregar…</p>
          ) : !data || data.totalsByPlatform.length === 0 ? (
            <p className="text-sm text-muted-foreground">Ainda sem eventos de partilha.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Plataforma</TableHead>
                  <TableHead className="text-right">Contagem</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.totalsByPlatform.map((row) => (
                  <TableRow key={row.platform}>
                    <TableCell className="capitalize">{row.platform}</TableCell>
                    <TableCell className="text-right font-mono">{row.count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Itens mais partilhados</CardTitle>
          <CardDescription>Top 20, últimos {data?.sinceDays ?? 30} dias</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">A carregar…</p>
          ) : !data || data.topItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">Ainda sem eventos de partilha.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tipo</TableHead>
                  <TableHead>ID do Item</TableHead>
                  <TableHead className="text-right">Partilhas</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.topItems.map((row) => (
                  <TableRow key={`${row.itemType}-${row.itemId}`}>
                    <TableCell className="capitalize">{row.itemType}</TableCell>
                    <TableCell className="font-mono text-xs truncate max-w-[200px]">{row.itemId}</TableCell>
                    <TableCell className="text-right font-mono">{row.count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function DeleteButton({ onConfirm, description }: { onConfirm: () => void; description: string }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
          <Trash2 className="w-4 h-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Tens a certeza?</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}