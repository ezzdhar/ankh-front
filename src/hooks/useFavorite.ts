import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { ApiResponse, ApiErrorResponse } from "@/types/api";
import { AxiosError } from "axios";
import { toast } from "sonner";
import i18n from "@/i18n";
import { Product } from "./useProducts";
import Cookies from "js-cookie";

export const GUEST_FAVORITES_STORAGE_KEY = "ankh_guest_favorites";

export interface FavoriteItem {
  id: number;
  product: Product;
  created_at: string;
}

export function getGuestFavorites(): FavoriteItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(GUEST_FAVORITES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function setGuestFavorites(items: FavoriteItem[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(GUEST_FAVORITES_STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.error("Failed to save guest favorites", e);
  }
}

export function clearGuestFavorites(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(GUEST_FAVORITES_STORAGE_KEY);
  } catch (e) {
    console.error("Failed to clear guest favorites", e);
  }
}

export function isGuestFavorite(productId: number | string): boolean {
  const items = getGuestFavorites();
  const idNum = Number(productId);
  return items.some((item) => item.product?.id === idNum || item.id === idNum);
}

export async function syncGuestFavoritesToServer(token: string) {
  const items = getGuestFavorites();
  if (!items || items.length === 0) return;

  for (const item of items) {
    const prodId = item.product?.id || item.id;
    if (!prodId) continue;
    try {
      const formData = new FormData();
      formData.append("product_id", prodId.toString());

      await api.post("/api/v1/favorites", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (e) {
      console.error(
        "[Sync Guest Favorites] Failed to sync favorite to server",
        item,
        e,
      );
    }
  }

  clearGuestFavorites();
}

export function useFavorites(page = 1, perPage = 10) {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("token") || Cookies.get("token")
      : null;

  return useQuery<ApiResponse<FavoriteItem[]>>({
    queryKey: ["favorites", token ? "auth" : "guest", page, perPage],
    queryFn: async () => {
      const currentToken =
        typeof window !== "undefined"
          ? localStorage.getItem("token") || Cookies.get("token")
          : null;

      if (currentToken) {
        const response = await api.get<ApiResponse<FavoriteItem[]>>(
          "/api/v1/favorites",
          {
            params: { page, per_page: perPage },
          },
        );
        return response.data;
      }

      const allItems = getGuestFavorites();
      const startIndex = (page - 1) * perPage;
      const paginatedItems = allItems.slice(startIndex, startIndex + perPage);
      const totalPages = Math.ceil(allItems.length / perPage) || 1;

      return {
        success: true,
        status: 200,
        message: "",
        data: paginatedItems,
        paginate: {
          current_page: page,
          last_page: totalPages,
          per_page: perPage,
          total: allItems.length,
        },
      };
    },
  });
}

export type ToggleFavoritePayload =
  | number
  | string
  | {
      productId: number | string;
      product?: Product;
    };

export function useToggleFavorite() {
  const queryClient = useQueryClient();

  return useMutation<
    ApiResponse,
    AxiosError<ApiErrorResponse>,
    ToggleFavoritePayload
  >({
    mutationFn: async (payload: ToggleFavoritePayload) => {
      const productId =
        typeof payload === "object" ? payload.productId : payload;
      const productObj =
        typeof payload === "object" ? payload.product : undefined;

      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("token") || Cookies.get("token")
          : null;

      if (token) {
        const formData = new FormData();
        formData.append("product_id", productId.toString());

        const response = await api.post<ApiResponse>(
          "/api/v1/favorites",
          formData,
        );
        return response.data;
      }

      // Guest Flow
      const currentFavorites = getGuestFavorites();
      const numId = Number(productId);
      const existsIndex = currentFavorites.findIndex(
        (item) => item.product?.id === numId || item.id === numId,
      );

      let updatedFavorites: FavoriteItem[];
      let message = "";

      if (existsIndex > -1) {
        updatedFavorites = currentFavorites.filter(
          (item) => item.product?.id !== numId && item.id !== numId,
        );
        message = i18n.t("wishlist:removedSuccess") || "Removed from wishlist";
      } else {
        const newItem: FavoriteItem = {
          id: numId,
          product: productObj || ({ id: numId } as Product),
          created_at: new Date().toISOString(),
        };
        updatedFavorites = [newItem, ...currentFavorites];
        message = i18n.t("wishlist:toastSuccess") || "Added to wishlist";
      }

      setGuestFavorites(updatedFavorites);
      return {
        success: true,
        status: 200,
        message,
        data: null,
        paginate: null,
      } as ApiResponse;
    },
    onSuccess: (data) => {
      toast.dismiss();
      toast.success(data.message || i18n.t("wishlist:toastSuccess"));
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      queryClient.invalidateQueries({ queryKey: ["product"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (error) => {
      toast.dismiss();
      toast.error(
        error.response?.data?.message || i18n.t("errors.somethingWentWrong"),
      );
    },
  });
}

