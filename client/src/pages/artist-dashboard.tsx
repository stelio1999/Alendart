import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { formatArtworkPrice } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { ResponsiveImage } from "@/components/responsive-image";
import { BLOG_SIZES } from "@shared/responsive-image";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import {
  Plus,
  Image as ImageIcon,
  FileText,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Save,
  Palette,
  X,
  LogIn,
  User,
  Globe,
  Loader2
} from "lucide-react";
import { SiInstagram, SiX, SiFacebook, SiYoutube, SiTiktok, SiBehance, SiDribbble, SiDeviantart, SiPinterest } from "react-icons/si";
import { FaLinkedin } from "react-icons/fa6";
import type { Artist, ArtworkWithArtist, BlogPost, InsertArtwork, InsertBlogPost, OrderWithArtwork } from "@shared/schema";
import { ORDER_STATUSES, ORDER_TRANSITIONS } from "@shared/schema";
import { ShoppingBag, Package, Mail, Search, Filter, ChevronRight, Ban, ArrowRight } from "lucide-react";

function FileUploadField({
  id,
  label,
  uploading,
  imageUrl,
  previewAlt,
  onFileSelect,
  testId,
}: {
  id: string;
  label: string;
  uploading: boolean;
  imageUrl: string;
  previewAlt: string;
  onFileSelect: (file: File) => void;
  testId?: string;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <Input
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          disabled={uploading}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFileSelect(file);
          }}
          data-testid={testId}
        />
        {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
      </div>
      {imageUrl && (
        <img
          src={imageUrl}
          alt={previewAlt}
          loading="lazy"
          width={400}
          height={300}
          className="mt-2 rounded-md max-h-40 object-contain border"
        />
      )}
    </div>
  );
}

const socialPlatformsList = [
  { key: "website", label: "Website", icon: Globe, placeholder: "https://oteusite.com" },
  { key: "instagram", label: "Instagram", icon: SiInstagram, placeholder: "https://instagram.com/utilizador" },
  { key: "x", label: "X (Twitter)", icon: SiX, placeholder: "https://x.com/utilizador" },
  { key: "facebook", label: "Facebook", icon: SiFacebook, placeholder: "https://facebook.com/utilizador" },
  { key: "youtube", label: "YouTube", icon: SiYoutube, placeholder: "https://youtube.com/@canal" },
  { key: "tiktok", label: "TikTok", icon: SiTiktok, placeholder: "https://tiktok.com/@utilizador" },
  { key: "linkedin", label: "LinkedIn", icon: FaLinkedin, placeholder: "https://linkedin.com/in/utilizador" },
  { key: "behance", label: "Behance", icon: SiBehance, placeholder: "https://behance.net/utilizador" },
  { key: "dribbble", label: "Dribbble", icon: SiDribbble, placeholder: "https://dribbble.com/utilizador" },
  { key: "deviantart", label: "DeviantArt", icon: SiDeviantart, placeholder: "https://deviantart.com/utilizador" },
  { key: "pinterest", label: "Pinterest", icon: SiPinterest, placeholder: "https://pinterest.com/utilizador" },
];

export default function ArtistDashboard() {
  const { toast } = useToast();
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const [artworkDialogOpen, setArtworkDialogOpen] = useState(false);
  const [blogDialogOpen, setBlogDialogOpen] = useState(false);
  const [editingArtwork, setEditingArtwork] = useState<ArtworkWithArtist | null>(null);
  const [editingBlogPost, setEditingBlogPost] = useState<BlogPost | null>(null);
  const [portfolioTab, setPortfolioTab] = useState<"published" | "drafts">("published");
  const [blogTab, setBlogTab] = useState<"published" | "drafts">("published");

  const [profileForm, setProfileForm] = useState({
    name: "",
    avatarUrl: "",
    bio: "",
    country: "",
    specialization: "",
    email: "",
    galleryTemplate: "contemporary",
    socialLinks: {} as Record<string, string>,
  });
  const [profileEditing, setProfileEditing] = useState(false);
  const [prevProfileSyncKey, setPrevProfileSyncKey] = useState<{ myArtist: Artist | undefined; profileEditing: boolean }>({ myArtist: undefined, profileEditing: false });

  const [artworkForm, setArtworkForm] = useState({
    title: "",
    description: "",
    imageUrl: "",
    price: "",
    priceOnRequest: true,
    medium: "",
    dimensions: "",
    year: new Date().getFullYear().toString(),
    category: "painting",
    isPublished: false,
    isForSale: true,
    isReadyForExhibition: false,
    exhibitionOrder: "",
  });

  const [blogForm, setBlogForm] = useState({
    title: "",
    content: "",
    excerpt: "",
    coverImageUrl: "",
    isPublished: false,
  });

  const [artworkUploading, setArtworkUploading] = useState(false);
  const [blogCoverUploading, setBlogCoverUploading] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);

  const handleImageUpload = async (
    file: File,
    endpoint: string,
    onSuccess: (imageUrl: string) => void,
    setUploading: (v: boolean) => void,
  ) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch(endpoint, {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Falha no carregamento");
      }
      const data = await res.json();
      onSuccess(data.imageUrl);
      toast({ title: "Imagem carregada com sucesso" });
    } catch (error: any) {
      toast({ title: error.message || "Falha ao carregar a imagem", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const { data: myArtist, isLoading: myArtistLoading, error: myArtistError } = useQuery<Artist>({
    queryKey: ["/api/artists/me"],
    enabled: isAuthenticated,
    retry: false,
  });

  const selectedArtist = myArtist;
  const selectedArtistId = myArtist?.id;

  const { data: artworks, isLoading: artworksLoading } = useQuery<ArtworkWithArtist[]>({
    queryKey: ["/api/artists", selectedArtistId, "artworks"],
    enabled: !!selectedArtistId,
  });

  const { data: blogPosts, isLoading: blogLoading } = useQuery<BlogPost[]>({
    queryKey: ["/api/artists", selectedArtistId, "blog"],
    enabled: !!selectedArtistId,
  });

  const { data: artistOrders, isLoading: ordersLoading } = useQuery<OrderWithArtwork[]>({
    queryKey: ["/api/artists", selectedArtistId, "orders"],
    enabled: !!selectedArtistId,
  });

  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("all");
  const [orderBuyerSearch, setOrderBuyerSearch] = useState("");

  const filteredOrders = (artistOrders || []).filter((order) => {
    const matchesStatus = orderStatusFilter === "all" || order.status === orderStatusFilter;
    const matchesBuyer = !orderBuyerSearch || 
      order.buyerName.toLowerCase().includes(orderBuyerSearch.toLowerCase()) ||
      order.buyerEmail.toLowerCase().includes(orderBuyerSearch.toLowerCase());
    return matchesStatus && matchesBuyer;
  });

  const updateOrderStatusMutation = useMutation({
    mutationFn: async ({ orderId, status }: { orderId: string; status: string }) => {
      return apiRequest("PATCH", `/api/orders/${orderId}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/artists", selectedArtistId, "orders"] });
      toast({ title: "Estado da encomenda actualizado" });
    },
    onError: (error: Error) => {
      toast({ title: "Falha ao actualizar o estado", description: error.message, variant: "destructive" });
    },
  });

  if (myArtist !== prevProfileSyncKey.myArtist || profileEditing !== prevProfileSyncKey.profileEditing) {
    setPrevProfileSyncKey({ myArtist, profileEditing });
    if (myArtist && !profileEditing) {
      setProfileForm({
        name: myArtist.name || "",
        avatarUrl: myArtist.avatarUrl || "",
        bio: myArtist.bio || "",
        country: myArtist.country || "",
        specialization: myArtist.specialization || "",
        email: myArtist.email || "",
        galleryTemplate: myArtist.galleryTemplate || "contemporary",
        socialLinks: (myArtist.socialLinks as Record<string, string>) || {},
      });
    }
  }

  const updateProfileMutation = useMutation({
    mutationFn: async (data: { name: string; avatarUrl: string; bio: string; country: string; specialization: string; email: string; galleryTemplate: string; socialLinks: Record<string, string> }) => {
      return apiRequest("PATCH", `/api/artists/${selectedArtistId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/artists/me"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artists"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artists", selectedArtistId] });
      setProfileEditing(false);
      toast({ title: "Perfil actualizado com sucesso" });
    },
    onError: () => {
      toast({ title: "Falha ao actualizar o perfil", variant: "destructive" });
    },
  });

  const createArtworkMutation = useMutation({
    mutationFn: async (data: InsertArtwork) => {
      return apiRequest("POST", "/api/artworks", data);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/artists", selectedArtistId, "artworks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artists", selectedArtistId, "gallery"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artworks"] });
      setArtworkDialogOpen(false);
      resetArtworkForm();
      setPortfolioTab(variables.isPublished ? "published" : "drafts");
      toast({ title: "Obra criada com sucesso" });
    },
    onError: () => {
      toast({ title: "Falha ao criar a obra", variant: "destructive" });
    },
  });

  const updateArtworkMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertArtwork> }) => {
      return apiRequest("PATCH", `/api/artworks/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/artists", selectedArtistId, "artworks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artists", selectedArtistId, "gallery"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artworks"] });
      setArtworkDialogOpen(false);
      setEditingArtwork(null);
      resetArtworkForm();
      toast({ title: "Obra actualizada com sucesso" });
    },
    onError: () => {
      toast({ title: "Falha ao actualizar a obra", variant: "destructive" });
    },
  });

  const deleteArtworkMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/artworks/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/artists", selectedArtistId, "artworks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artists", selectedArtistId, "gallery"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artworks"] });
      toast({ title: "Obra eliminada com sucesso" });
    },
    onError: () => {
      toast({ title: "Falha ao eliminar a obra", variant: "destructive" });
    },
  });

  const createBlogPostMutation = useMutation({
    mutationFn: async (data: InsertBlogPost) => {
      return apiRequest("POST", "/api/blog", data);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/artists", selectedArtistId, "blog"] });
      setBlogDialogOpen(false);
      resetBlogForm();
      setBlogTab(variables.isPublished ? "published" : "drafts");
      toast({ title: "Artigo do blog criado com sucesso" });
    },
    onError: () => {
      toast({ title: "Falha ao criar o artigo do blog", variant: "destructive" });
    },
  });

  const updateBlogPostMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertBlogPost> }) => {
      return apiRequest("PATCH", `/api/blog/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/artists", selectedArtistId, "blog"] });
      setBlogDialogOpen(false);
      setEditingBlogPost(null);
      resetBlogForm();
      toast({ title: "Artigo do blog actualizado com sucesso" });
    },
    onError: () => {
      toast({ title: "Falha ao actualizar o artigo do blog", variant: "destructive" });
    },
  });

  const deleteBlogPostMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/blog/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/artists", selectedArtistId, "blog"] });
      toast({ title: "Artigo do blog eliminado com sucesso" });
    },
    onError: () => {
      toast({ title: "Falha ao eliminar o artigo do blog", variant: "destructive" });
    },
  });

  const resetArtworkForm = () => {
    setArtworkForm({
      title: "",
      description: "",
      imageUrl: "",
      price: "",
      priceOnRequest: true,
      medium: "",
      dimensions: "",
      year: new Date().getFullYear().toString(),
      category: "painting",
      isPublished: false,
      isForSale: true,
      isReadyForExhibition: false,
      exhibitionOrder: "",
    });
  };

  const resetBlogForm = () => {
    setBlogForm({
      title: "",
      content: "",
      excerpt: "",
      coverImageUrl: "",
      isPublished: false,
    });
  };

  const handleArtworkSubmit = () => {
    if (!selectedArtistId) return;
    
    const data: InsertArtwork = {
      artistId: selectedArtistId,
      title: artworkForm.title,
      description: artworkForm.description || "",
      imageUrl: artworkForm.imageUrl,
      price: artworkForm.priceOnRequest ? null : artworkForm.price,
      priceOnRequest: artworkForm.priceOnRequest,
      medium: artworkForm.medium || "",
      dimensions: artworkForm.dimensions || null,
      year: artworkForm.year ? parseInt(artworkForm.year) : null,
      category: artworkForm.category || "painting",
      isPublished: artworkForm.isPublished,
      isForSale: artworkForm.isForSale,
      isReadyForExhibition: artworkForm.isReadyForExhibition,
      exhibitionOrder: artworkForm.exhibitionOrder ? parseInt(artworkForm.exhibitionOrder) : null,
    };

    if (editingArtwork) {
      updateArtworkMutation.mutate({ id: editingArtwork.id, data });
    } else {
      createArtworkMutation.mutate(data);
    }
  };

  const handleBlogSubmit = () => {
    if (!selectedArtistId) return;

    const data: InsertBlogPost = {
      artistId: selectedArtistId,
      title: blogForm.title,
      content: blogForm.content,
      excerpt: blogForm.excerpt || null,
      coverImageUrl: blogForm.coverImageUrl || null,
      isPublished: blogForm.isPublished,
    };

    if (editingBlogPost) {
      updateBlogPostMutation.mutate({ id: editingBlogPost.id, data });
    } else {
      createBlogPostMutation.mutate(data);
    }
  };

  const openEditArtwork = (artwork: ArtworkWithArtist) => {
    setEditingArtwork(artwork);
    setArtworkForm({
      title: artwork.title,
      description: artwork.description || "",
      imageUrl: artwork.imageUrl,
      price: artwork.price ?? "",
      priceOnRequest: artwork.priceOnRequest ?? false,
      medium: artwork.medium || "",
      dimensions: artwork.dimensions || "",
      year: artwork.year?.toString() || "",
      category: artwork.category || "painting",
      isPublished: artwork.isPublished ?? false,
      isForSale: artwork.isForSale ?? true,
      isReadyForExhibition: artwork.isReadyForExhibition ?? false,
      exhibitionOrder: artwork.exhibitionOrder?.toString() || "",
    });
    setArtworkDialogOpen(true);
  };

  const openEditBlogPost = (post: BlogPost) => {
    setEditingBlogPost(post);
    setBlogForm({
      title: post.title,
      content: post.content,
      excerpt: post.excerpt || "",
      coverImageUrl: post.coverImageUrl || "",
      isPublished: post.isPublished ?? false,
    });
    setBlogDialogOpen(true);
  };

  const publishedArtworkList = (artworks ?? []).filter((a) => a.isPublished);
  const draftArtworkList = (artworks ?? []).filter((a) => !a.isPublished);
  const publishedBlogList = (blogPosts ?? []).filter((p) => p.isPublished);
  const draftBlogList = (blogPosts ?? []).filter((p) => !p.isPublished);

  const togglePublishArtwork = (artwork: ArtworkWithArtist) => {
    updateArtworkMutation.mutate({
      id: artwork.id,
      data: { isPublished: !artwork.isPublished } as Partial<InsertArtwork>,
    });
  };

  const togglePublishBlogPost = (post: BlogPost) => {
    updateBlogPostMutation.mutate({
      id: post.id,
      data: { isPublished: !post.isPublished } as Partial<InsertBlogPost>,
    });
  };

  const renderArtworkCard = (artwork: ArtworkWithArtist) => (
    <Card key={artwork.id} className="overflow-hidden" data-testid={`card-artwork-${artwork.id}`}>
      <div className="aspect-4/3 relative">
        <img
          src={artwork.imageUrl}
          alt={artwork.title}
          loading="lazy"
          width={400}
          height={300}
          className="w-full h-full object-cover"
        />
        <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
          {!artwork.isPublished && (
            <Badge variant="secondary">
              <EyeOff className="h-3 w-3 mr-1" />
              Rascunho
            </Badge>
          )}
          {artwork.isPublished && !artwork.isForSale && (
            <Badge variant="secondary">Não está à venda</Badge>
          )}
          {artwork.isPublished && artwork.isReadyForExhibition && (
            <Badge variant="default">
              Na Galeria{artwork.exhibitionOrder ? ` #${artwork.exhibitionOrder}` : ""}
            </Badge>
          )}
        </div>
      </div>
      <CardContent className="p-4">
        <h3 className="font-semibold truncate">{artwork.title}</h3>
        {artwork.isPublished && artwork.isForSale && (
          <p className="text-sm text-muted-foreground">{formatArtworkPrice(artwork)}</p>
        )}
      </CardContent>
      <CardFooter className="p-4 pt-0 gap-2 flex-wrap">
        <Button
          variant="outline"
          size="sm"
          onClick={() => togglePublishArtwork(artwork)}
          disabled={updateArtworkMutation.isPending}
          data-testid={`button-toggle-publish-artwork-${artwork.id}`}
        >
          {artwork.isPublished ? (
            <>
              <EyeOff className="h-4 w-4 mr-1" />
              Despublicar
            </>
          ) : (
            <>
              <Eye className="h-4 w-4 mr-1" />
              Publicar
            </>
          )}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => openEditArtwork(artwork)}
          data-testid={`button-edit-artwork-${artwork.id}`}
        >
          <Edit className="h-4 w-4 mr-1" />
          Editar
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => deleteArtworkMutation.mutate(artwork.id)}
          disabled={deleteArtworkMutation.isPending}
          data-testid={`button-delete-artwork-${artwork.id}`}
        >
          <Trash2 className="h-4 w-4 mr-1" />
          Eliminar
        </Button>
      </CardFooter>
    </Card>
  );

  const renderBlogCard = (post: BlogPost) => (
    <Card key={post.id} data-testid={`card-blog-${post.id}`}>
      <CardHeader className="flex-row items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <CardTitle className="truncate">{post.title}</CardTitle>
            <Badge variant={post.isPublished ? "default" : "secondary"}>
              {post.isPublished ? (
                <>
                  <Eye className="h-3 w-3 mr-1" />
                  Publicado
                </>
              ) : (
                <>
                  <EyeOff className="h-3 w-3 mr-1" />
                  Rascunho
                </>
              )}
            </Badge>
          </div>
          <CardDescription>
            {post.excerpt || post.content.substring(0, 150) + "..."}
          </CardDescription>
        </div>
        {post.coverImageUrl && (
          <ResponsiveImage
            src={post.coverImageUrl}
            alt={post.title}
            sizes={BLOG_SIZES.listCard}
            loading="lazy"
            decoding="async"
            width={96}
            height={64}
            className="w-24 h-16 object-cover rounded-md"
          />
        )}
      </CardHeader>
      <CardFooter className="gap-2 flex-wrap">
        <Button
          variant="outline"
          size="sm"
          onClick={() => togglePublishBlogPost(post)}
          disabled={updateBlogPostMutation.isPending}
          data-testid={`button-toggle-publish-blog-${post.id}`}
        >
          {post.isPublished ? (
            <>
              <EyeOff className="h-4 w-4 mr-1" />
              Despublicar
            </>
          ) : (
            <>
              <Eye className="h-4 w-4 mr-1" />
              Publicar
            </>
          )}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => openEditBlogPost(post)}
          data-testid={`button-edit-blog-${post.id}`}
        >
          <Edit className="h-4 w-4 mr-1" />
          Editar
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => deleteBlogPostMutation.mutate(post.id)}
          disabled={deleteBlogPostMutation.isPending}
          data-testid={`button-delete-blog-${post.id}`}
        >
          <Trash2 className="h-4 w-4 mr-1" />
          Eliminar
        </Button>
      </CardFooter>
    </Card>
  );

  if (authLoading || myArtistLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[60vh] text-center">
        <Palette className="h-16 w-16 text-muted-foreground mb-6" />
        <h1 className="font-serif text-3xl font-bold mb-2">Painel do Artista</h1>
        <p className="text-muted-foreground mb-6 max-w-md">
          Inicia sessão para gerir as tuas obras e artigos do blog. Usa a tua conta Google ou email.
        </p>
        <Button asChild size="lg" data-testid="button-login">
          <a href="/api/login">
            <LogIn className="h-4 w-4 mr-2" />
            Iniciar Sessão para Continuar
          </a>
        </Button>
      </div>
    );
  }

  if (user?.approvalStatus && user.approvalStatus !== "approved") {
    const isRejected = user.approvalStatus === "rejected";
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[60vh] text-center">
        <Palette className="h-16 w-16 text-muted-foreground mb-6" />
        <h1 className="font-serif text-3xl font-bold mb-2">
          {isRejected ? "Conta não aprovada" : "Aprovação pendente"}
        </h1>
        <p className="text-muted-foreground mb-6 max-w-md">
          {isRejected
            ? "Um administrador não aprovou esta conta. Contacta o suporte se acreditas que é um engano."
            : "A tua conta está à espera da aprovação de um administrador. Poderás configurar o teu perfil de artista assim que for aprovada."}
        </p>
      </div>
    );
  }

  if (!myArtist && !myArtistLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[300px]">
        <div className="text-center space-y-4">
          <Palette className="h-12 w-12 text-primary mx-auto animate-pulse" />
          <h2 className="font-serif text-xl font-semibold">A configurar o teu perfil de artista...</h2>
          <p className="text-muted-foreground text-sm">Isto demorará apenas um momento</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <Avatar className="h-12 w-12">
            <AvatarImage src={selectedArtist?.avatarUrl || undefined} alt={selectedArtist?.name || "Artista"} />
            <AvatarFallback className="font-serif">
              {selectedArtist?.name.split(" ").map((n) => n[0]).join("")}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="font-serif text-2xl font-bold">{selectedArtist?.name}</h1>
            <p className="text-sm text-muted-foreground">O Teu Painel de Artista</p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="artworks" className="space-y-6">
        <TabsList>
          <TabsTrigger value="artworks" data-testid="tab-artworks">
            <ImageIcon className="h-4 w-4 mr-2" />
            Obras
          </TabsTrigger>
          <TabsTrigger value="blog" data-testid="tab-blog">
            <FileText className="h-4 w-4 mr-2" />
            Artigos do Blog
          </TabsTrigger>
          <TabsTrigger value="orders" data-testid="tab-orders">
            <ShoppingBag className="h-4 w-4 mr-2" />
            Encomendas
          </TabsTrigger>
          <TabsTrigger value="profile" data-testid="tab-profile">
            <User className="h-4 w-4 mr-2" />
            Perfil
          </TabsTrigger>
        </TabsList>

        <TabsContent value="artworks" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-semibold text-lg">As Minhas Obras</h2>
            <Dialog open={artworkDialogOpen} onOpenChange={(open) => {
              setArtworkDialogOpen(open);
              if (!open) {
                setEditingArtwork(null);
                resetArtworkForm();
              }
            }}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-artwork">
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar Obra
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>{editingArtwork ? "Editar Obra" : "Adicionar Nova Obra"}</DialogTitle>
                  <DialogDescription>
                    {editingArtwork ? "Actualiza os detalhes da tua obra" : "Adiciona uma nova peça ao teu portfólio"}
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="title">Título *</Label>
                    <Input
                      id="title"
                      value={artworkForm.title}
                      onChange={(e) => setArtworkForm({ ...artworkForm, title: e.target.value })}
                      placeholder="Título da obra"
                      data-testid="input-artwork-title"
                    />
                  </div>
                  <FileUploadField
                    id="imageUpload"
                    label="Imagem *"
                    uploading={artworkUploading}
                    imageUrl={artworkForm.imageUrl}
                    previewAlt="Pré-visualização"
                    testId="input-artwork-image"
                    onFileSelect={(file) =>
                      handleImageUpload(
                        file,
                        "/api/upload/artwork",
                        (url) => setArtworkForm(prev => ({ ...prev, imageUrl: url })),
                        setArtworkUploading,
                      )
                    }
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="price">
                        {artworkForm.priceOnRequest ? "Preço" : "Preço *"}
                      </Label>
                      <Input
                        id="price"
                        value={artworkForm.priceOnRequest ? "" : artworkForm.price}
                        onChange={(e) => setArtworkForm({ ...artworkForm, price: e.target.value })}
                        placeholder={artworkForm.priceOnRequest ? "Preço sob consulta" : "1000"}
                        disabled={artworkForm.priceOnRequest}
                        data-testid="input-artwork-price"
                      />
                      <div className="flex items-center gap-2">
                        <Switch
                          id="priceOnRequest"
                          checked={artworkForm.priceOnRequest}
                          onCheckedChange={(checked) =>
                            setArtworkForm({ ...artworkForm, priceOnRequest: checked })
                          }
                          data-testid="switch-artwork-price-on-request"
                        />
                        <Label htmlFor="priceOnRequest" className="text-sm font-normal">
                          Preço sob consulta
                        </Label>
                      </div>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="year">Ano</Label>
                      <Input
                        id="year"
                        value={artworkForm.year}
                        onChange={(e) => setArtworkForm({ ...artworkForm, year: e.target.value })}
                        placeholder="2024"
                        data-testid="input-artwork-year"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="medium">Técnica</Label>
                      <Input
                        id="medium"
                        value={artworkForm.medium}
                        onChange={(e) => setArtworkForm({ ...artworkForm, medium: e.target.value })}
                        placeholder="Óleo sobre tela"
                        data-testid="input-artwork-medium"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="dimensions">Dimensões (cm)</Label>
                      <Input
                        id="dimensions"
                        value={artworkForm.dimensions}
                        onChange={(e) => setArtworkForm({ ...artworkForm, dimensions: e.target.value })}
                        placeholder="60 x 80"
                        data-testid="input-artwork-dimensions"
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="description">Descrição</Label>
                    <Textarea
                      id="description"
                      value={artworkForm.description}
                      onChange={(e) => setArtworkForm({ ...artworkForm, description: e.target.value })}
                      placeholder="Descreve a tua obra..."
                      rows={3}
                      data-testid="input-artwork-description"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="artworkIsPublished"
                      checked={artworkForm.isPublished}
                      onCheckedChange={(checked) => setArtworkForm({
                        ...artworkForm,
                        isPublished: checked,
                        isForSale: checked ? artworkForm.isForSale : false,
                        isReadyForExhibition: checked ? artworkForm.isReadyForExhibition : false,
                      })}
                      data-testid="switch-artwork-published"
                    />
                    <Label htmlFor="artworkIsPublished">Publicar no portfólio</Label>
                  </div>
                  {!artworkForm.isPublished && (
                    <p className="text-xs text-muted-foreground -mt-2">
                      Os rascunhos permanecem privados. Publica para activar as opções de venda e galeria.
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <Switch
                      id="isForSale"
                      checked={artworkForm.isForSale}
                      disabled={!artworkForm.isPublished}
                      onCheckedChange={(checked) => setArtworkForm({ ...artworkForm, isForSale: checked })}
                      data-testid="switch-artwork-for-sale"
                    />
                    <Label htmlFor="isForSale" className={!artworkForm.isPublished ? "text-muted-foreground" : ""}>
                      Disponível para venda
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="isReadyForExhibition"
                      checked={artworkForm.isReadyForExhibition}
                      disabled={!artworkForm.isPublished}
                      onCheckedChange={(checked) => setArtworkForm({ ...artworkForm, isReadyForExhibition: checked })}
                      data-testid="switch-artwork-exhibition"
                    />
                    <Label htmlFor="isReadyForExhibition" className={!artworkForm.isPublished ? "text-muted-foreground" : ""}>
                      Pronta para exposição
                    </Label>
                  </div>
                  {artworkForm.isReadyForExhibition && (
                    <div className="space-y-1.5">
                      <Label htmlFor="exhibitionOrder">Ordem na exposição</Label>
                      <Input
                        id="exhibitionOrder"
                        type="number"
                        min="1"
                        value={artworkForm.exhibitionOrder}
                        onChange={(e) => setArtworkForm({ ...artworkForm, exhibitionOrder: e.target.value })}
                        placeholder="Ordem de apresentação na galeria (1, 2, 3...)"
                        data-testid="input-artwork-exhibition-order"
                      />
                    </div>
                  )}
                </div>
                <DialogFooter>
                  <Button 
                    onClick={handleArtworkSubmit}
                    disabled={!artworkForm.title || !artworkForm.imageUrl || (!artworkForm.priceOnRequest && !artworkForm.price) || artworkUploading || createArtworkMutation.isPending || updateArtworkMutation.isPending}
                    data-testid="button-save-artwork"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {editingArtwork ? "Actualizar" : "Criar"} Obra
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {artworksLoading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="aspect-4/3 rounded-md" />
              ))}
            </div>
          ) : artworks && artworks.length > 0 ? (
            <Tabs value={portfolioTab} onValueChange={(v) => setPortfolioTab(v as "published" | "drafts")}>
              <TabsList>
                <TabsTrigger value="published" data-testid="tab-artworks-published">
                  Publicadas ({publishedArtworkList.length})
                </TabsTrigger>
                <TabsTrigger value="drafts" data-testid="tab-artworks-drafts">
                  Rascunhos ({draftArtworkList.length})
                </TabsTrigger>
              </TabsList>
              <TabsContent value="published" className="mt-4">
                {publishedArtworkList.length > 0 ? (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {publishedArtworkList.map(renderArtworkCard)}
                  </div>
                ) : (
                  <Card className="p-8 text-center">
                    <p className="text-muted-foreground text-sm">Sem obras publicadas. Abre um rascunho e activa o botão Publicar.</p>
                  </Card>
                )}
              </TabsContent>
              <TabsContent value="drafts" className="mt-4">
                {draftArtworkList.length > 0 ? (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {draftArtworkList.map(renderArtworkCard)}
                  </div>
                ) : (
                  <Card className="p-8 text-center">
                    <p className="text-muted-foreground text-sm">Sem rascunhos. As novas obras ficam como rascunho até as publicares.</p>
                  </Card>
                )}
              </TabsContent>
            </Tabs>
          ) : (
            <Card className="p-12 text-center">
              <Palette className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-semibold mb-2">Ainda sem obras</h3>
              <p className="text-muted-foreground mb-4">Começa a adicionar as tuas obras para mostrares o teu portfólio</p>
              <Button onClick={() => setArtworkDialogOpen(true)} data-testid="button-add-first-artwork">
                <Plus className="h-4 w-4 mr-2" />
                Adiciona a Tua Primeira Obra
              </Button>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="blog" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-semibold text-lg">Os Meus Artigos do Blog</h2>
            <Dialog open={blogDialogOpen} onOpenChange={(open) => {
              setBlogDialogOpen(open);
              if (!open) {
                setEditingBlogPost(null);
                resetBlogForm();
              }
            }}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-blog">
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Artigo
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                  <DialogTitle>{editingBlogPost ? "Editar Artigo do Blog" : "Criar Novo Artigo do Blog"}</DialogTitle>
                  <DialogDescription>
                    Partilha os teus pensamentos, inspirações e percurso artístico
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="blogTitle">Título *</Label>
                    <Input
                      id="blogTitle"
                      value={blogForm.title}
                      onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })}
                      placeholder="Título do artigo"
                      data-testid="input-blog-title"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="blogExcerpt">Excerto</Label>
                    <Input
                      id="blogExcerpt"
                      value={blogForm.excerpt}
                      onChange={(e) => setBlogForm({ ...blogForm, excerpt: e.target.value })}
                      placeholder="Breve resumo do teu artigo"
                      data-testid="input-blog-excerpt"
                    />
                  </div>
                  <FileUploadField
                    id="blogCoverUpload"
                    label="Imagem de Capa"
                    uploading={blogCoverUploading}
                    imageUrl={blogForm.coverImageUrl}
                    previewAlt="Pré-visualização da capa"
                    testId="input-blog-cover"
                    onFileSelect={(file) =>
                      handleImageUpload(
                        file,
                        "/api/upload/blog-cover",
                        (url) => setBlogForm(prev => ({ ...prev, coverImageUrl: url })),
                        setBlogCoverUploading,
                      )
                    }
                  />
                  <div className="grid gap-2">
                    <Label htmlFor="blogContent">Conteúdo *</Label>
                    <Textarea
                      id="blogContent"
                      value={blogForm.content}
                      onChange={(e) => setBlogForm({ ...blogForm, content: e.target.value })}
                      placeholder="Escreve o teu artigo do blog..."
                      rows={8}
                      data-testid="input-blog-content"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="isPublished"
                      checked={blogForm.isPublished}
                      onCheckedChange={(checked) => setBlogForm({ ...blogForm, isPublished: checked })}
                      data-testid="switch-blog-published"
                    />
                    <Label htmlFor="isPublished">Publicar imediatamente</Label>
                  </div>
                </div>
                <DialogFooter>
                  <Button 
                    onClick={handleBlogSubmit}
                    disabled={!blogForm.title || !blogForm.content || blogCoverUploading || createBlogPostMutation.isPending || updateBlogPostMutation.isPending}
                    data-testid="button-save-blog"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {editingBlogPost ? "Actualizar" : "Criar"} Artigo
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {blogLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-32" />
              ))}
            </div>
          ) : blogPosts && blogPosts.length > 0 ? (
            <Tabs value={blogTab} onValueChange={(v) => setBlogTab(v as "published" | "drafts")}>
              <TabsList>
                <TabsTrigger value="published" data-testid="tab-blog-published">
                  Publicados ({publishedBlogList.length})
                </TabsTrigger>
                <TabsTrigger value="drafts" data-testid="tab-blog-drafts">
                  Rascunhos ({draftBlogList.length})
                </TabsTrigger>
              </TabsList>
              <TabsContent value="published" className="mt-4">
                {publishedBlogList.length > 0 ? (
                  <div className="space-y-4">{publishedBlogList.map(renderBlogCard)}</div>
                ) : (
                  <Card className="p-8 text-center">
                    <p className="text-muted-foreground text-sm">Ainda sem artigos publicados.</p>
                  </Card>
                )}
              </TabsContent>
              <TabsContent value="drafts" className="mt-4">
                {draftBlogList.length > 0 ? (
                  <div className="space-y-4">{draftBlogList.map(renderBlogCard)}</div>
                ) : (
                  <Card className="p-8 text-center">
                    <p className="text-muted-foreground text-sm">Sem rascunhos.</p>
                  </Card>
                )}
              </TabsContent>
            </Tabs>
          ) : (
            <Card className="p-12 text-center">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-semibold mb-2">Ainda sem artigos no blog</h3>
              <p className="text-muted-foreground mb-4">Partilha o teu percurso artístico com o teu público</p>
              <Button onClick={() => setBlogDialogOpen(true)} data-testid="button-add-first-blog">
                <Plus className="h-4 w-4 mr-2" />
                Escreve o Teu Primeiro Artigo
              </Button>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="orders" className="space-y-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <h2 className="font-semibold text-lg">Registo de Encomendas</h2>
            <Badge variant="secondary" data-testid="text-order-count">
              {filteredOrders.length} de {artistOrders?.length || 0} encomendas
            </Badge>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Pesquisar por nome ou email do comprador..."
                value={orderBuyerSearch}
                onChange={(e) => setOrderBuyerSearch(e.target.value)}
                className="pl-9"
                data-testid="input-order-search"
              />
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              <Button
                variant={orderStatusFilter === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setOrderStatusFilter("all")}
                data-testid="button-filter-all"
              >
                Todas
              </Button>
              {ORDER_STATUSES.map((s) => (
                <Button
                  key={s}
                  variant={orderStatusFilter === s ? "default" : "outline"}
                  size="sm"
                  onClick={() => setOrderStatusFilter(s)}
                  className="capitalize"
                  data-testid={`button-filter-${s}`}
                >
                  {s}
                </Button>
              ))}
            </div>
          </div>

          {ordersLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <Skeleton className="h-20 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredOrders.length > 0 ? (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const transitions = ORDER_TRANSITIONS[order.status] || [];
                const nextStep = transitions.find((t) => t !== "canceled");
                const canCancel = transitions.includes("canceled");

                return (
                  <Card key={order.id} data-testid={`card-order-${order.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className="w-16 h-16 rounded-md overflow-hidden shrink-0">
                          <img
                            src={order.artwork.imageUrl}
                            alt={order.artwork.title}
                            loading="lazy"
                            width={64}
                            height={64}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-start justify-between gap-4 flex-wrap">
                            <div>
                              <h3 className="font-serif font-semibold" data-testid={`text-order-artwork-${order.id}`}>{order.artwork.title}</h3>
                              <p className="text-sm text-muted-foreground">{order.artwork.medium}</p>
                            </div>
                            <div className="text-right space-y-1">
                              <p className="font-bold text-primary" data-testid={`text-order-price-${order.id}`}>
                                ${parseFloat(order.totalAmount).toLocaleString()}
                              </p>
                              <Badge
                                variant={
                                  order.status === "closed" ? "default" :
                                  order.status === "canceled" ? "destructive" :
                                  order.status === "pending" ? "secondary" : "outline"
                                }
                                className="capitalize"
                                data-testid={`badge-order-status-${order.id}`}
                              >
                                {order.status}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex items-center gap-4 flex-wrap text-sm text-muted-foreground">
                            <span data-testid={`text-order-buyer-${order.id}`}>
                              <User className="h-3 w-3 inline mr-1" />
                              {order.buyerName}
                            </span>
                            <span data-testid={`text-order-email-${order.id}`}>
                              <Mail className="h-3 w-3 inline mr-1" />
                              {order.buyerEmail}
                            </span>
                            <span>
                              <Package className="h-3 w-3 inline mr-1" />
                              {order.shippingAddress}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4 flex-wrap pt-1">
                            <p className="text-xs text-muted-foreground">
                              {new Date(order.createdAt).toLocaleDateString("pt-MZ", {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                            {transitions.length > 0 && (
                              <div className="flex items-center gap-2 flex-wrap">
                                {nextStep && (
                                  <Button
                                    size="sm"
                                    onClick={() => updateOrderStatusMutation.mutate({ orderId: order.id, status: nextStep })}
                                    disabled={updateOrderStatusMutation.isPending}
                                    data-testid={`button-order-next-${order.id}`}
                                  >
                                    <ArrowRight className="h-3 w-3 mr-1" />
                                    <span className="capitalize">{nextStep}</span>
                                  </Button>
                                )}
                                {canCancel && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => updateOrderStatusMutation.mutate({ orderId: order.id, status: "canceled" })}
                                    disabled={updateOrderStatusMutation.isPending}
                                    data-testid={`button-order-cancel-${order.id}`}
                                  >
                                    <Ban className="h-3 w-3 mr-1" />
                                    Cancelar
                                  </Button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : artistOrders && artistOrders.length > 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Filter className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-serif text-lg font-semibold mb-1">Nenhuma encomenda corresponde</h3>
                <p className="text-sm text-muted-foreground">
                  Tenta ajustar os filtros para ver mais encomendas.
                </p>
                <Button variant="outline" className="mt-4" onClick={() => { setOrderStatusFilter("all"); setOrderBuyerSearch(""); }} data-testid="button-clear-filters">
                  Limpar Filtros
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <ShoppingBag className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-serif text-lg font-semibold mb-1">Ainda sem encomendas</h3>
                <p className="text-sm text-muted-foreground">
                  Quando alguém comprar a tua obra, os detalhes da encomenda aparecerão aqui.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="profile" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-semibold text-lg">O Meu Perfil</h2>
            {!profileEditing ? (
              <Button onClick={() => setProfileEditing(true)} data-testid="button-edit-profile">
                <Edit className="h-4 w-4 mr-2" />
                Editar Perfil
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setProfileEditing(false);
                    if (myArtist) {
                      setProfileForm({
                        name: myArtist.name || "",
                        avatarUrl: myArtist.avatarUrl || "",
                        bio: myArtist.bio || "",
                        country: myArtist.country || "",
                        specialization: myArtist.specialization || "",
                        email: myArtist.email || "",
                        galleryTemplate: myArtist.galleryTemplate || "contemporary",
                        socialLinks: (myArtist.socialLinks as Record<string, string>) || {},
                      });
                    }
                  }}
                  data-testid="button-cancel-profile"
                >
                  Cancelar
                </Button>
                <Button
                  onClick={() => {
                    const cleanedLinks = Object.fromEntries(
                      Object.entries(profileForm.socialLinks).filter(([, v]) => v.trim())
                    );
                    updateProfileMutation.mutate({ ...profileForm, socialLinks: cleanedLinks });
                  }}
                  disabled={updateProfileMutation.isPending || avatarUploading || !profileForm.name.trim()}
                  data-testid="button-save-profile"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {updateProfileMutation.isPending ? "A guardar..." : "Guardar Alterações"}
                </Button>
              </div>
            )}
          </div>

          <Card>
            <CardContent className="p-6 space-y-6">
              <div className="flex items-start gap-6">
                <div className="flex flex-col items-center gap-2">
                  <Avatar className="h-24 w-24">
                    <AvatarImage src={profileForm.avatarUrl || undefined} alt={profileForm.name} />
                    <AvatarFallback className="font-serif text-2xl">
                      {profileForm.name.split(" ").map((n) => n[0]).join("")}
                    </AvatarFallback>
                  </Avatar>
                  {profileEditing && (
                    <FileUploadField
                      id="profile-avatar"
                      label=""
                      uploading={avatarUploading}
                      imageUrl=""
                      previewAlt="Foto de perfil"
                      onFileSelect={(file) =>
                        handleImageUpload(
                          file,
                          "/api/upload/avatar",
                          (imageUrl) => setProfileForm(prev => ({ ...prev, avatarUrl: imageUrl })),
                          setAvatarUploading,
                        )
                      }
                      testId="input-profile-avatar"
                    />
                  )}
                </div>
                {!profileEditing ? (
                  <div className="flex-1 space-y-2">
                    <h3 className="font-serif text-xl font-bold" data-testid="text-profile-name">{profileForm.name}</h3>
                    {profileForm.specialization && (
                      <Badge variant="secondary" data-testid="text-profile-specialization">{profileForm.specialization}</Badge>
                    )}
                    {profileForm.country && (
                      <p className="text-sm text-muted-foreground" data-testid="text-profile-country">{profileForm.country}</p>
                    )}
                    {profileForm.email && (
                      <p className="text-sm text-muted-foreground" data-testid="text-profile-email">
                        <Mail className="h-3 w-3 inline mr-1" />
                        {profileForm.email}
                      </p>
                    )}
                    {profileForm.bio ? (
                      <p className="text-sm leading-relaxed whitespace-pre-wrap" data-testid="text-profile-bio">{profileForm.bio}</p>
                    ) : (
                      <p className="text-sm text-muted-foreground italic">Ainda sem biografia</p>
                    )}
                    {Object.values(profileForm.socialLinks).some(v => v) && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {socialPlatformsList.map((platform) => {
                          const url = profileForm.socialLinks[platform.key];
                          if (!url) return null;
                          const Icon = platform.icon;
                          return (
                            <a key={platform.key} href={url} target="_blank" rel="noopener noreferrer" data-testid={`link-dashboard-social-${platform.key}`}>
                              <Button variant="outline" size="icon">
                                <Icon className="h-4 w-4" />
                              </Button>
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 space-y-4">
                    <div className="grid gap-2">
                      <Label htmlFor="profile-name">Nome *</Label>
                      <Input
                        id="profile-name"
                        value={profileForm.name}
                        onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                        placeholder="O teu nome"
                        data-testid="input-profile-name"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="profile-specialization">Especialização</Label>
                        <Input
                          id="profile-specialization"
                          value={profileForm.specialization}
                          onChange={(e) => setProfileForm({ ...profileForm, specialization: e.target.value })}
                          placeholder="ex.: Pintura a Óleo"
                          data-testid="input-profile-specialization"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="profile-country">País</Label>
                        <Input
                          id="profile-country"
                          value={profileForm.country}
                          onChange={(e) => setProfileForm({ ...profileForm, country: e.target.value })}
                          placeholder="ex.: Moçambique"
                          data-testid="input-profile-country"
                        />
                      </div>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="profile-email">Email de Notificação</Label>
                      <Input
                        id="profile-email"
                        type="email"
                        value={profileForm.email}
                        onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                        placeholder="o.teu@email.com"
                        data-testid="input-profile-email"
                      />
                      <p className="text-xs text-muted-foreground">As notificações de encomendas serão enviadas para este endereço de email.</p>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="profile-bio">Biografia / Descrição</Label>
                      <Textarea
                        id="profile-bio"
                        value={profileForm.bio}
                        onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                        placeholder="Fala aos visitantes sobre ti, a tua arte e o teu percurso..."
                        className="min-h-[120px]"
                        data-testid="input-profile-bio"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label>Ligações às Redes Sociais</Label>
                      <div className="space-y-3">
                        {socialPlatformsList.map((platform) => {
                          const Icon = platform.icon;
                          return (
                            <div key={platform.key} className="flex items-center gap-3">
                              <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                              <Input
                                value={profileForm.socialLinks[platform.key] || ""}
                                onChange={(e) => setProfileForm({
                                  ...profileForm,
                                  socialLinks: { ...profileForm.socialLinks, [platform.key]: e.target.value }
                                })}
                                placeholder={platform.placeholder}
                                data-testid={`input-social-${platform.key}`}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}