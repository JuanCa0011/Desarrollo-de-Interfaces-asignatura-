import { supabase } from '../config/supabase';
import type { Product } from '../interfaces/Product';

export const getProducts = async (): Promise<Product[]> => {
  const { data, error } = await supabase.from('products').select('*').order('created_at', { ascending: false });

  if (error) throw new Error(error.message, { cause: error });
  return data ?? [];
};
