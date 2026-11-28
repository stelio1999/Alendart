// Abre automaticamente o modal da obra quando o URL contém `?artwork=<slug>` (#569).
// Usado em páginas pai que albergam o ArtworkDetailDialog (loja, galeria,
// perfil do artista, galeria do curador). Mantém o URL sincronizado: fechar o modal
// remove o parâmetro, abri-lo (programaticamente ou via este efeito) define-o.

import { useEffect, useRef } from "react";
import { useSearch } from "wouter";
import type { ArtworkWithArtist } from "@shared/schema";

interface Options {
  artworks: ArtworkWithArtist[] | undefined;
  selected: ArtworkWithArtist | null;
  setSelected: (a: ArtworkWithArtist | null) => void;
}

export function useArtworkModalFromQuery({ artworks, selected, setSelected }: Options) {
  const search = useSearch();
  const targetSlug = new URLSearchParams(search).get("artwork");
  const lastAppliedSlug = useRef<string | null>(null);

  // Quando o slug do URL muda (ou as obras terminam de carregar), abre a
  // obra correspondente. Registamos o último slug tratado para que o utilizador
  // ao fechar o modal não o reabra imediatamente no render seguinte. Importante: não
  // registar o slug como "aplicado" até encontrarmos uma correspondência — caso contrário
  // o primeiro render (antes da query de obras resolver) marcá-lo-ia como
  // aplicado e nunca abriríamos o modal quando os dados chegassem.
  useEffect(() => {
    if (!targetSlug) {
      lastAppliedSlug.current = null;
      return;
    }
    if (!artworks) return;
    if (lastAppliedSlug.current === targetSlug) return;
    const match = artworks.find((a) => a.slug === targetSlug);
    if (match) {
      setSelected(match);
      lastAppliedSlug.current = targetSlug;
    }
  }, [artworks, targetSlug, setSelected]);

  // Quando o modal fecha (selected passa de aberto → null), remove ?artwork=
  // do URL para que atualizar a página não o reabra. Crucialmente, só
  // removemos na transição — no render inicial `selected` é null E
  // o URL pode conter `?artwork=`; removê-lo aí competiria com a query
  // de obras e o modal nunca abriria.
  const prevSelected = useRef<typeof selected>(null);
  useEffect(() => {
    const wasOpen = prevSelected.current !== null;
    const isClosed = selected === null;
    prevSelected.current = selected;
    if (!wasOpen || !isClosed) return;
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (url.searchParams.has("artwork")) {
      url.searchParams.delete("artwork");
      window.history.replaceState(
        {},
        "",
        url.pathname + (url.search ? url.search : "") + url.hash,
      );
      lastAppliedSlug.current = null;
    }
  }, [selected]);
}