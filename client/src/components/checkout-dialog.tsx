import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { ArtworkWithArtist } from "@shared/schema";
import { CheckCircle, Loader2 } from "lucide-react";
import { formatPrice } from "@/lib/utils";

interface CartItem {
  artwork: ArtworkWithArtist;
  quantity: number;
}

interface CheckoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CartItem[];
  total: number;
  onSuccess: () => void;
}

const checkoutSchema = z.object({
  buyerName: z.string().min(2, "O nome deve ter pelo menos 2 caracteres"),
  buyerEmail: z.string().email("Introduza um endereço de email válido"),
  shippingAddress: z.string().min(10, "Introduza um endereço de envio completo"),
});

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

export function CheckoutDialog({
  open,
  onOpenChange,
  items,
  total,
  onSuccess,
}: CheckoutDialogProps) {
  const { toast } = useToast();
  const [isComplete, setIsComplete] = useState(false);

  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      buyerName: "",
      buyerEmail: "",
      shippingAddress: "",
    },
  });

  const createOrderMutation = useMutation({
    mutationFn: async (data: CheckoutFormValues) => {
      const orderPromises = items.map((item) =>
        apiRequest("POST", "/api/orders", {
          artworkId: item.artwork.id,
          buyerName: data.buyerName,
          buyerEmail: data.buyerEmail,
          shippingAddress: data.shippingAddress,
          totalAmount: item.artwork.price,
          status: "pending",
        })
      );
      return Promise.all(orderPromises);
    },
    onSuccess: () => {
      setIsComplete(true);
      toast({
        title: "Encomenda efectuada com sucesso!",
        description: "Receberá um email de confirmação em breve.",
      });
      setTimeout(() => {
        setIsComplete(false);
        form.reset();
        onSuccess();
      }, 2000);
    },
    onError: () => {
      toast({
        title: "Falha ao efectuar a encomenda",
        description: "Por favor, tente novamente mais tarde.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CheckoutFormValues) => {
    createOrderMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        {isComplete ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CheckCircle className="h-16 w-16 text-green-500 mb-4" />
            <DialogTitle className="font-serif text-2xl mb-2">
              Encomenda confirmada!
            </DialogTitle>
            <DialogDescription>
              Obrigado pela sua compra. A sua encomenda está a ser processada.
            </DialogDescription>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="font-serif text-xl">Finalizar compra</DialogTitle>
              <DialogDescription>
                Complete a sua encomenda de {items.length} {items.length > 1 ? "artigos" : "artigo"} - Total: {formatPrice(total)}
              </DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="buyerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome completo</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="João Silva"
                          {...field}
                          data-testid="input-buyer-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="buyerEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Endereço de email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="joao@exemplo.com"
                          {...field}
                          data-testid="input-buyer-email"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="shippingAddress"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Endereço de envio</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Av. Julius Nyerere, 123, Maputo, Moçambique"
                          className="resize-none"
                          {...field}
                                                   data-testid="input-shipping-address"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => onOpenChange(false)}
                    data-testid="button-cancel-checkout"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={createOrderMutation.isPending}
                    data-testid="button-place-order"
                  >
                    {createOrderMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        A processar...
                      </>
                    ) : (
                      "Efectuar encomenda"
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}