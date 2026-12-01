// Estructura de la tabla "products" en Supabase
export interface Product {
  id: number;
  titulo: string;
  autor?: string | null;
  tecnologia?: string | null;
  enlace_comic?: string | null; // cómic en .pdf
  enlace_teaser?: string | null; // vídeo .mp4
  enlace_video?: string | null; // vídeo en YouTube
  imagen?: string | null; // imagen de portada
  created_at: string; // fecha
}
