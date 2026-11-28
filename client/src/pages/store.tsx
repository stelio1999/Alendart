import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import { useSearch } from "wouter";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, SlidersHorizontal, Grid3X3, LayoutList, X } from "lucide-react";
import { ArtworkCard } from "@/components/artwork-card";
import { formatArtworkPrice } from "@/lib/utils";
import { ArtworkDetailDialog } from "@/components/artwork-detail-dialog";
import { useArtworkModalFromQuery } from "@/hooks/use-modal-from-query";
import type { ArtworkWithArtist } from "@shared/schema";

const categories = [
  "Todas",
  "Pintura",
  "Escultura",
  "Fotografia",
  "Arte Digital",
  "Técnica Mista",
  "Desenho",
];

const sortOptions = [
  { value: "newest", label: "Mais Recentes" },
  { value: "price-low", label: "Preço: Do Menor ao Maior" },
  { value: "price-high", label: "Preço: Do Maior ao Menor" },
  { value: "title", label: "Título A-Z" },
];

export default function Store() {
  const search = useSearch();
  const initialSearch = new URLSearchParams(search).get("search") ?? "";
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [prevSearch, setPrevSearch] = useState(search);

  if (search !== prevSearch) {
    setPrevSearch(search);
    const q = new URLSearchParams(search).get("search") ?? "";
    if (q) setSearchQuery(q);
  }
  const [selectedCategory, setSelectedCategory] = useState("Todas");
  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedArtwork, setSelectedArtwork] = useState<ArtworkWithArtist | null>(null);

  const { data: artworks, isLoading } = useQuery<ArtworkWithArtist[]>({
    queryKey: ["/api/artworks"],
  });

  useArtworkModalFromQuery({
    artworks,
    selected: selectedArtwork,
    setSelected: setSelectedArtwork,
  });

  const isGlobalSearch = !!new URLSearchParams(search).get("search");

  const filteredArtworks =
    artworks
      ?.filter((artwork) => isGlobalSearch && searchQuery ? true : artwork.isForSale)
      .filter((artwork) =>
        selectedCategory === "Todas" ? true : artwork.category === selectedCategory
      )
      .filter(
        (artwork) =>
          artwork.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          artwork.artist.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          artwork.description.toLowerCase().includes(searchQuery.toLowerCase())
      )
      .sort((a, b) => {
        const priceOf = (p: typeof a) =>
          p.priceOnRequest || p.price == null ? null : parseFloat(p.price);
        const pa = priceOf(a);
        const pb = priceOf(b);
        switch (sortBy) {
          case "price-low":
            if (pa == null) return 1;
            if (pb == null) return -1;
            return pa - pb;
          case "price-high":
            if (pa == null) return 1;
            if (pb == null) return -1;
            return pb - pa;
          case "title":
            return a.title.localeCompare(b.title);
          default:
            return 0;
        }
      }) || [];

  const activeFilters = [
    ...(selectedCategory !== "Todas" ? [{ type: "category", value: selectedCategory }] : []),
    ...(searchQuery ? [{ type: "search", value: searchQuery }] : []),
  ];

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("Todas");
    setSortBy("newest");
  };

  return (
    <div className="min-h-screen p-6 space-y-6">
      <Helmet><title>Loja de Arte — Alem Dart</title></Helmet>
      {/* Cabeçalho */}
      <div className="space-y-1">
        <h1 className="font-serif text-3xl font-bold">Loja de Arte</h1>
        <p className="text-muted-foreground">
          Descobre e colecciona obras originais de artistas talentosos
        </p>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Pesquisar obras, artistas..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search"
          />
        </div>

        <div className="flex gap-2">
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-[140px]" data-testid="select-category">
              <SlidersHorizontal className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[160px]" data-testid="select-sort">
              <SelectValue placeholder="Ordenar por" />
            </SelectTrigger>
            <SelectContent>
              {sortOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex border rounded-md">
            <Button
              variant={viewMode === "grid" ? "secondary" : "ghost"}
              size="icon"
              onClick={() => setViewMode("grid")}
              data-testid="button-view-grid"
            >
              <Grid3X3 className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "secondary" : "ghost"}
              size="icon"
              onClick={() => setViewMode("list")}
              data-testid="button-view-list"
            >
              <LayoutList className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Filtros Activos */}
      {activeFilters.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-muted-foreground">Filtros activos:</span>
          {activeFilters.map((filter, index) => (
            <Badge key={index} variant="secondary" className="gap-1">
              {filter.value}
              <button
                onClick={() => {
                  if (filter.type === "category") setSelectedCategory("Todas");
                  if (filter.type === "search") setSearchQuery("");
                }}
                className="ml-1 hover:bg-muted-foreground/20 rounded-full"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          <Button variant="ghost" size="sm" onClick={clearFilters} data-testid="button-clear-filters">
            Limpar tudo
          </Button>
        </div>
      )}

      {/* Contagem de Resultados */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {isLoading ? "A carregar..." : `${filteredArtworks.length} obras encontradas`}
        </span>
      </div>

      {/* Grelha de Obras */}
      <section aria-labelledby="store-results-heading">
      <h2 id="store-results-heading" className="sr-only">Obras de arte</h2>
      {isLoading ? (
        <div
          className={
            viewMode === "grid"
              ? "grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
              : "space-y-4"
          }
        >
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="aspect-4/5 rounded-md" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : filteredArtworks.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
            <Search className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="font-serif text-xl font-semibold mb-2">Nenhuma obra encontrada</h3>
          <p className="text-muted-foreground mb-4">
            Tenta ajustar a pesquisa ou os filtros para encontrares o que procuras.
          </p>
          <Button variant="outline" onClick={clearFilters} data-testid="button-clear-filters-empty">
            Limpar Filtros
          </Button>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredArtworks.map((artwork) => (
            <ArtworkCard
              key={artwork.id}
              artwork={artwork}
              onViewDetails={() => setSelectedArtwork(artwork)}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredArtworks.map((artwork) => (
            <div
              key={artwork.id}
              className="flex gap-4 p-4 bg-card rounded-lg border hover-elevate cursor-pointer"
              onClick={() => setSelectedArtwork(artwork)}
              data-testid={`list-item-${artwork.id}`}
            >
              <div className="w-24 h-24 shrink-0 rounded-md overflow-hidden">
                <img
                  src={artwork.imageUrl}
                  alt={artwork.title}
                  loading="lazy"
                  width={96}
                  height={96}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-serif font-semibold truncate">{artwork.title}</h3>
                <p className="text-sm text-muted-foreground">{artwork.artist.name}</p>
                <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                  {artwork.description?.replace(/#featured\b/gi, "").trim()}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-bold text-primary text-lg">
                  {formatArtworkPrice(artwork)}
                </p>
                <Badge variant="outline" className="mt-2">
                  {artwork.medium}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      )}
      </section>

      <ArtworkDetailDialog
        artwork={selectedArtwork}
        open={!!selectedArtwork}
        onOpenChange={(open) => !open && setSelectedArtwork(null)}
      />
    </div>
  );
}