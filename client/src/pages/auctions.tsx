import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Gavel, Clock, TrendingUp, Users, Loader2, CheckCircle } from "lucide-react";
import { formatDistanceToNow, format, isPast, isFuture } from "date-fns";
import type { AuctionWithArtwork, Bid } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatPrice } from "@/lib/utils";

const bidSchema = z.object({
  bidderName: z.string().min(2, "O nome deve ter pelo menos 2 caracteres"),
  amount: z.number().positive("O valor da licitação deve ser positivo"),
});


type BidFormValues = z.infer<typeof bidSchema>;

function getAuctionStatus(auction: AuctionWithArtwork) {
  const now = new Date();
  const startTime = new Date(auction.startTime);
  const endTime = new Date(auction.endTime);

  if (isFuture(startTime)) return "upcoming";
  if (isPast(endTime)) return "ended";
  return "active";
}

function AuctionCard({
  auction,
  onBid,
}: {
  auction: AuctionWithArtwork;
  onBid: () => void;
}) {
  const status = getAuctionStatus(auction);
  const currentBid = parseFloat(auction.currentBid || auction.startingPrice);
  const startingPrice = parseFloat(auction.startingPrice);
  const endTime = new Date(auction.endTime);
  const startTime = new Date(auction.startTime);

  const progressPercent = Math.min(
    ((currentBid - startingPrice) / startingPrice) * 100 + 50,
    100
  );

  return (
    <Card className="overflow-hidden hover-elevate" data-testid={`card-auction-${auction.id}`}>
      <div className="relative aspect-4/3 overflow-hidden">
        <img
          src={auction.artwork.imageUrl}
          alt={auction.artwork.title}
          loading="lazy"
          width={400}
          height={300}
          className="w-full h-full object-cover"
        />
        <Badge
          className={`absolute top-3 right-3 ${
            status === "active"
              ? "bg-green-500"
              : status === "upcoming"
              ? "bg-blue-500"
              : "bg-gray-500"
          }`}
        >
          {status === "active" ? "Ao Vivo" : status === "upcoming" ? "Brevemente" : "Terminado"}
        </Badge>
      </div>

      <CardContent className="p-4 space-y-4">
        <div>
          <h3 className="font-serif font-bold text-lg truncate">{auction.artwork.title}</h3>
          <p className="text-sm text-muted-foreground">{auction.artwork.artist.name}</p>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">
              {status === "active" ? "Licitação Actual" : status === "upcoming" ? "Preço Inicial" : "Licitação Final"}
            </span>
            <span className="font-bold text-primary" data-testid={`text-bid-${auction.id}`}>
              {formatPrice(currentBid)}
            </span>
          </div>
          {status === "active" && (
            <Progress value={progressPercent} className="h-2" />
          )}
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          {status === "active" ? (
            <span>Termina {formatDistanceToNow(endTime, { addSuffix: true })}</span>
          ) : status === "upcoming" ? (
            <span>Começa {formatDistanceToNow(startTime, { addSuffix: true })}</span>
          ) : (
            <span>Terminou {formatDistanceToNow(endTime, { addSuffix: true })}</span>
          )}
        </div>

        {status === "active" && (
          <Button className="w-full" onClick={onBid} data-testid={`button-bid-${auction.id}`}>
            <Gavel className="h-4 w-4 mr-2" />
            Fazer Licitação
          </Button>
        )}

        {status === "upcoming" && (
          <Button className="w-full" variant="outline" disabled>
            <Clock className="h-4 w-4 mr-2" />
            Em Breve
          </Button>
        )}

        {status === "ended" && (
          <Button className="w-full" variant="secondary" disabled>
            <CheckCircle className="h-4 w-4 mr-2" />
            Leilão Terminado
          </Button>
        )}
      </CardContent>
    </Card>
  );
}


export default function Auctions() {
  const [selectedAuction, setSelectedAuction] = useState<AuctionWithArtwork | null>(null);
  const [activeTab, setActiveTab] = useState("active");
  const { toast } = useToast();

  const { data: auctions, isLoading } = useQuery<AuctionWithArtwork[]>({
    queryKey: ["/api/auctions"],
  });

  const { data: bids, isLoading: bidsLoading } = useQuery<Bid[]>({
    queryKey: [`/api/auctions/${selectedAuction?.id}/bids`],
    enabled: !!selectedAuction,
  });

  const form = useForm<BidFormValues>({
    resolver: zodResolver(bidSchema),
    defaultValues: {
      bidderName: "",
      amount: 0,
    },
  });

  const placeBidMutation = useMutation({
    mutationFn: async (data: BidFormValues) => {
      if (!selectedAuction) throw new Error("No auction selected");
      return apiRequest("POST", `/api/auctions/${selectedAuction.id}/bids`, {
        bidderName: data.bidderName,
        amount: data.amount.toString(),
      });
    },
    onSuccess: () => {
      toast({
        title: "Bid placed successfully!",
        description: "Your bid has been recorded.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auctions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auctions", selectedAuction?.id, "bids"] });
      setSelectedAuction(null);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to place bid",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: BidFormValues) => {
    if (!selectedAuction) return;
    const currentBid = parseFloat(selectedAuction.currentBid || selectedAuction.startingPrice);
    const minIncrement = parseFloat(selectedAuction.minimumIncrement);

    if (data.amount < currentBid + minIncrement) {
      form.setError("amount", {
        message: `Minimum bid is ${formatPrice(currentBid + minIncrement)}`,
      });
      return;
    }

    placeBidMutation.mutate(data);
  };

  const categorizedAuctions = {
    active: auctions?.filter((a) => getAuctionStatus(a) === "active") || [],
    upcoming: auctions?.filter((a) => getAuctionStatus(a) === "upcoming") || [],
    ended: auctions?.filter((a) => getAuctionStatus(a) === "ended") || [],
  };

  return (
    <div className="min-h-screen p-6 space-y-6">
      <Helmet><title>Leilões — Alem Dart</title></Helmet>
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold">Leilões ao Vivo</h1>
          <p className="text-muted-foreground">
            Licita em obras exclusivas de artistas renomados
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span>{categorizedAuctions.active.length} Ao Vivo</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <div className="w-3 h-3 rounded-full bg-blue-500" />
            <span>{categorizedAuctions.upcoming.length} Brevemente</span>
          </div>
        </div>
      </div>

      {/* Estatísticas */}
      <div className="grid sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-full bg-primary/10">
              <Gavel className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">{auctions?.length || 0}</p>
              <p className="text-sm text-muted-foreground">Total de Leilões</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-full bg-green-500/10">
              <TrendingUp className="h-6 w-6 text-green-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{categorizedAuctions.active.length}</p>
              <p className="text-sm text-muted-foreground">Activos Agora</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-full bg-blue-500/10">
              <Users className="h-6 w-6 text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {formatPrice(auctions
                  ?.reduce(
                    (sum, a) => sum + parseFloat(a.currentBid || a.startingPrice),
                    0
                  ) ?? 0)}
              </p>
              <p className="text-sm text-muted-foreground">Valor Total</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Separadores de Leilões */}
      <section aria-labelledby="auctions-results-heading">
      <h2 id="auctions-results-heading" className="sr-only">Leilões</h2>
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="active" data-testid="tab-active">
            Activos ({categorizedAuctions.active.length})
          </TabsTrigger>
          <TabsTrigger value="upcoming" data-testid="tab-upcoming">
            Brevemente ({categorizedAuctions.upcoming.length})
          </TabsTrigger>
          <TabsTrigger value="ended" data-testid="tab-ended">
            Terminados ({categorizedAuctions.ended.length})
          </TabsTrigger>
        </TabsList>

        {["active", "upcoming", "ended"].map((tab) => (
          <TabsContent key={tab} value={tab} className="mt-6">
            {isLoading ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Card key={i} className="overflow-hidden">
                    <Skeleton className="aspect-4/3" />
                    <CardContent className="p-4 space-y-3">
                      <Skeleton className="h-6 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-10 w-full" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : categorizedAuctions[tab as keyof typeof categorizedAuctions].length === 0 ? (
              <div className="text-center py-16">
                <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                  <Gavel className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="font-serif text-xl font-semibold mb-2">
                  Sem leilões {tab === "active" ? "activos" : tab === "upcoming" ? "futuros" : "terminados"}
                </h3>
                <p className="text-muted-foreground">
                  {tab === "active"
                    ? "Volta em breve para leilões ao vivo!"
                    : tab === "upcoming"
                    ? "Novos leilões serão anunciados em breve."
                    : "Ainda não terminaram leilões."}
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {categorizedAuctions[tab as keyof typeof categorizedAuctions].map(
                  (auction) => (
                    <AuctionCard
                      key={auction.id}
                      auction={auction}
                      onBid={() => {
                        setSelectedAuction(auction);
                        const currentBid = parseFloat(
                          auction.currentBid || auction.startingPrice
                        );
                        const minIncrement = parseFloat(auction.minimumIncrement);
                        form.setValue("amount", currentBid + minIncrement);
                      }}
                    />
                  )
                )}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
      </section>

      {/* Diálogo de Licitação */}
      <Dialog
        open={!!selectedAuction}
        onOpenChange={(open) => !open && setSelectedAuction(null)}
      >
        <DialogContent className="sm:max-w-[500px]">
          {selectedAuction && (
            <>
              <DialogHeader>
                <DialogTitle className="font-serif">Faz a Tua Licitação</DialogTitle>
                <DialogDescription>
                  Licitação em "{selectedAuction.artwork.title}" de{" "}
                  {selectedAuction.artwork.artist.name}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-6">
                <div className="flex gap-4">
                  <div className="w-24 h-24 rounded-md overflow-hidden shrink-0">
                    <img
                      src={selectedAuction.artwork.imageUrl}
                      alt={selectedAuction.artwork.title}
                      loading="lazy"
                      width={96}
                      height={96}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-2">
                    <div>
                      <p className="text-sm text-muted-foreground">Licitação Actual</p>
                      <p className="text-2xl font-bold text-primary">
                        {formatPrice(selectedAuction.currentBid || selectedAuction.startingPrice)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Incremento mínimo: {formatPrice(selectedAuction.minimumIncrement)}
                      </p>
                    </div>
                  </div>
                </div>

                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="bidderName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>O Teu Nome</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="João Silva"
                              {...field}
                              data-testid="input-bidder-name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>A Tua Licitação (&euro;)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="1"
                              name={field.name}
                              ref={field.ref}
                              onBlur={field.onBlur}
                              value={field.value}
                              onChange={(e) => field.onChange(e.target.valueAsNumber || 0)}
                              data-testid="input-bid-amount"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex gap-3 pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="flex-1"
                        onClick={() => setSelectedAuction(null)}
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="submit"
                        className="flex-1"
                        disabled={placeBidMutation.isPending}
                        data-testid="button-submit-bid"
                      >
                        {placeBidMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            A efectuar licitação...
                          </>
                        ) : (
                          <>
                            <Gavel className="h-4 w-4 mr-2" />
                            Fazer Licitação
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                </Form>

                {/* Licitações Recentes */}
                {bids && bids.length > 0 && (
                  <div className="border-t pt-4">
                    <h4 className="font-semibold mb-3">Licitações Recentes</h4>
                    <ScrollArea className="h-32">
                      <div className="space-y-2">
                        {bids.slice(0, 5).map((bid) => (
                          <div
                            key={bid.id}
                            className="flex items-center justify-between text-sm"
                          >
                            <div className="flex items-center gap-2">
                              <Avatar className="h-6 w-6">
                                <AvatarFallback className="text-xs">
                                  {bid.bidderName
                                    .split(" ")
                                    .map((n) => n[0])
                                    .join("")}
                                </AvatarFallback>
                              </Avatar>
                              <span>{bid.bidderName}</span>
                            </div>
                            <span className="font-medium">
                              {formatPrice(bid.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
