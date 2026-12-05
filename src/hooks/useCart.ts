import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { AxiosError } from "axios";
import { ApiResponse } from "@/types/api";
import { toast } from "sonner";
import i18n from "@/i18n";
import Cookies from "js-cookie";

export interface CartItem {
  id: number;
  product_id: number;
  product_variant_id: number;
  quantity: number;
  unit_price: string;
  total_price: string;
  product: {
    id: number;
    name: string;
    image: string;
    main_image?: string;
    images: { url: string }[];
    price: number;
    original_price?: number;
    slug?: string;
  };
  product_variant: {
    id: number;
    name: string | null;
    color_code?: string;
    size_name: string | null;
    price?: string;
    attribute_values?: Array<{
      id: number;
      name: string;
      attribute: {
        id: number;
        name: string;
      };
      color_code?: string;
    }>;
  };
}

export interface CartData {
  items: CartItem[];
  sub_total: string;
  tax_amount: string;
  discount_amount: string;
  shipping_cost: string;
  total: string;
  coupon_code: string | null;
}

export const GUEST_CART_STORAGE_KEY = "ankh_guest_cart";
export const GUEST_COUPON_STORAGE_KEY = "ankh_guest_coupon";

/** Coupon code a guest applied (validated by the server, kept in the browser). */
export function getGuestCoupon(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(GUEST_COUPON_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setGuestCoupon(code: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (code) localStorage.setItem(GUEST_COUPON_STORAGE_KEY, code);
    else localStorage.removeItem(GUEST_COUPON_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

/** Items in the shape the guest coupon / checkout endpoints expect. */
export function guestItemsPayload(items: CartItem[]) {
  return items.map((item) => ({
    product_id: item.product_id,
    product_variant_id: item.product_variant_id || null,
    quantity: item.quantity,
  }));
}

/**
 * Ask the server what a coupon is worth for these guest items.
 * Throws (axios error) when the coupon can't be used.
 */
async function checkGuestCoupon(code: string, items: CartItem[]) {
  const response = await api.post<
    ApiResponse<{ coupon_code: string; discount_amount: number }>
  >("/api/v1/guest-coupon", {
    coupon_code: code,
    items: guestItemsPayload(items),
  });
  return response.data;
}

export function getGuestCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(GUEST_CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function setGuestCart(items: CartItem[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.error("Failed to save guest cart to localStorage", e);
  }
}

export function clearGuestCart(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(GUEST_CART_STORAGE_KEY);
    localStorage.removeItem(GUEST_COUPON_STORAGE_KEY);
  } catch (e) {
    console.error("Failed to clear guest cart", e);
  }
}

export function calculateGuestCartTotals(
  items: CartItem[],
  coupon: { code: string; discount: number } | null = null,
): CartData {
  let subTotal = 0;
  let total = 0;

  items.forEach((item) => {
    const origPrice = parseFloat(
      item.product_variant?.price ||
        item.product?.original_price?.toString() ||
        item.product?.price?.toString() ||
        item.unit_price ||
        "0"
    );
    const unitPrice = parseFloat(item.unit_price || "0");
    subTotal += origPrice * item.quantity;
    total += unitPrice * item.quantity;
  });

  // discount_amount is the coupon discount only, like the server cart.
  // (Product discounts are already in unit_price and are worked out by the
  // cart/checkout pages from the items; adding them here counted them twice.)
  const couponDiscount = coupon ? Math.min(coupon.discount, total) : 0;

  return {
    items,
    sub_total: subTotal.toFixed(2),
    tax_amount: "0.00",
    discount_amount: couponDiscount.toFixed(2),
    shipping_cost: "0.00",
    total: (total - couponDiscount).toFixed(2),
    coupon_code: coupon?.code ?? null,
  };
}

export async function syncGuestCartToServer(token: string) {
  const items = getGuestCart();
  if (!items || items.length === 0) return;

  for (const item of items) {
    try {
      const formData = new FormData();
      formData.append("product_id", item.product_id.toString());
      if (item.product_variant_id) {
        formData.append(
          "product_variant_id",
          item.product_variant_id.toString(),
        );
      }
      formData.append("quantity", item.quantity.toString());

      await api.post("/api/v1/cart-items", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (e) {
      console.error(
        "[Sync Guest Cart] Failed to add item to server cart",
        item,
        e,
      );
    }
  }

  clearGuestCart();
}

export function useCart() {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("token") || Cookies.get("token")
      : null;

  return useQuery<ApiResponse<CartData>>({
    queryKey: ["cart", token ? "auth" : "guest"],
    queryFn: async (): Promise<ApiResponse<CartData>> => {
      const currentToken =
        typeof window !== "undefined"
          ? localStorage.getItem("token") || Cookies.get("token")
          : null;

      if (currentToken) {
        const response =
          await api.get<ApiResponse<CartData>>("/api/v1/cart-items");
        const body = response.data;
        // Drop items whose product was deleted (API returns "product": null),
        // otherwise the cart/checkout pages crash reading item.product.images
        if (body?.data?.items) {
          body.data.items = body.data.items.filter(
            (item) => item && item.product,
          );
        }
        return body;
      }

      const items = getGuestCart();

      // Re-check a stored coupon against the current items; drop it if it
      // no longer applies (e.g. the cart went below the minimum order).
      let coupon: { code: string; discount: number } | null = null;
      const couponCode = getGuestCoupon();
      if (couponCode && items.length > 0) {
        try {
          const result = await checkGuestCoupon(couponCode, items);
          if (result.success) {
            coupon = {
              code: result.data.coupon_code,
              discount: Number(result.data.discount_amount) || 0,
            };
          } else {
            setGuestCoupon(null);
          }
        } catch {
          setGuestCoupon(null);
        }
      } else if (couponCode) {
        setGuestCoupon(null);
      }

      const cartData = calculateGuestCartTotals(items, coupon);
      return {
        success: true,
        status: 200,
        message: "",
        data: cartData,
        paginate: null,
      };
    },
  });
}

export interface AddToCartInput {
  product_id: number;
  product_variant_id?: number;
  quantity: number;
  product?: {
    id: number;
    name: string;
    image: string;
    main_image?: string;
    images?: Array<{ url: string }> | string[];
    price: number | string;
    price_after_discount?: number | string;
    original_price?: number;
    slug?: string;
  };
  product_variant?: {
    id: number;
    name?: string | null;
    color_code?: string;
    size_name?: string | null;
    price?: string;
    attribute_values?: Array<{
      id: number;
      name: string;
      attribute: {
        id: number;
        name: string;
      };
      color_code?: string;
    }>;
  } | null;
}

export function useAddToCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: AddToCartInput) => {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("token") || Cookies.get("token")
          : null;

      if (token) {
        const formData = new FormData();
        formData.append("product_id", data.product_id.toString());
        if (data.product_variant_id) {
          formData.append(
            "product_variant_id",
            data.product_variant_id.toString(),
          );
        }
        formData.append("quantity", data.quantity.toString());

        const response = await api.post<ApiResponse>(
          "/api/v1/cart-items",
          formData,
        );
        return response.data;
      }

      // Guest Cart Flow
      const currentItems = getGuestCart();
      const variantId = data.product_variant_id || 0;
      const existingIndex = currentItems.findIndex(
        (item) =>
          item.product_id === data.product_id &&
          (item.product_variant_id || 0) === variantId,
      );

      const rawPrice =
        data.product_variant?.price ||
        (data.product?.price_after_discount
          ? String(data.product.price_after_discount)
          : String(data.product?.price || 0));
      const unitPriceNum = parseFloat(rawPrice) || 0;
      const unitPriceStr = unitPriceNum.toFixed(2);

      let updatedItems: CartItem[];
      if (existingIndex > -1) {
        updatedItems = [...currentItems];
        const existing = updatedItems[existingIndex];
        const newQty = existing.quantity + data.quantity;
        updatedItems[existingIndex] = {
          ...existing,
          quantity: newQty,
          total_price: (parseFloat(existing.unit_price) * newQty).toFixed(2),
        };
      } else {
        const rawImages = data.product?.images;
        const formattedImages: { url: string }[] = Array.isArray(rawImages)
          ? rawImages.map((img) =>
              typeof img === "string" ? { url: img } : img,
            )
          : [];

        const newItem: CartItem = {
          id: Date.now() + Math.floor(Math.random() * 1000),
          product_id: data.product_id,
          product_variant_id: variantId,
          quantity: data.quantity,
          unit_price: unitPriceStr,
          total_price: (unitPriceNum * data.quantity).toFixed(2),
          product: {
            id: data.product?.id || data.product_id,
            name: data.product?.name || "",
            image: data.product?.image || data.product?.main_image || "",
            main_image: data.product?.main_image,
            images: formattedImages,
            price:
              typeof data.product?.price === "number"
                ? data.product.price
                : parseFloat(data.product?.price?.toString() || "0"),
            original_price: data.product?.original_price,
            slug: data.product?.slug,
          },
          product_variant: {
            id: variantId,
            name: data.product_variant?.name || null,
            color_code: data.product_variant?.color_code,
            size_name: data.product_variant?.size_name || null,
            price: data.product_variant?.price,
            attribute_values: data.product_variant?.attribute_values,
          },
        };
        updatedItems = [newItem, ...currentItems];
      }

      setGuestCart(updatedItems);
      return {
        success: true,
        status: 200,
        message: i18n.t("cart:addedSuccess"),
        data: null,
      } as ApiResponse;
    },
    onSuccess: (data) => {
      if (data.success) {
        toast.dismiss();
        toast.success(i18n.t("cart:addedSuccess"));
        queryClient.invalidateQueries({ queryKey: ["cart"] });
      }
    },
    onError: (error: AxiosError<ApiResponse>) => {
      toast.dismiss();
      toast.error(
        error.response?.data?.message || i18n.t("errors:generic"),
      );
    },
  });
}

export function useUpdateCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, quantity }: { id: number; quantity: number }) => {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("token") || Cookies.get("token")
          : null;

      if (token) {
        const response = await api.put<ApiResponse>(
          `/api/v1/cart-items/${id}`,
          {
            quantity,
          },
        );
        return response.data;
      }

      const items = getGuestCart();
      const index = items.findIndex((i) => i.id === id);
      if (index > -1) {
        const item = items[index];
        items[index] = {
          ...item,
          quantity,
          total_price: (parseFloat(item.unit_price) * quantity).toFixed(2),
        };
        setGuestCart(items);
      }
      return {
        success: true,
        status: 200,
        message: "",
        data: null,
      } as ApiResponse;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("token") || Cookies.get("token")
          : null;

      if (token) {
        const response = await api.delete<ApiResponse>(
          `/api/v1/cart-items/${id}`,
        );
        return response.data;
      }

      const items = getGuestCart();
      const updated = items.filter((i) => i.id !== id);
      setGuestCart(updated);
      return {
        success: true,
        status: 200,
        message: "",
        data: null,
      } as ApiResponse;
    },
    onSuccess: () => {
      toast.dismiss();
      toast.success(i18n.t("cart:removedSuccess"));
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useClearCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("token") || Cookies.get("token")
          : null;

      if (token) {
        const response = await api.delete<ApiResponse>(
          "/api/v1/cart-items/clear",
        );
        return response.data;
      }

      clearGuestCart();
      return {
        success: true,
        status: 200,
        message: "",
        data: null,
      } as ApiResponse;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useApplyCoupon() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (coupon_code: string) => {
      const normalizedCouponCode = coupon_code.trim();
      if (!normalizedCouponCode) {
        throw new Error(i18n.t("cart:couponError"));
      }

      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("token") || Cookies.get("token")
          : null;

      // Guest: check the coupon on the server, then keep it in the browser
      if (!token) {
        const result = await checkGuestCoupon(normalizedCouponCode, getGuestCart());
        if (result.success) {
          setGuestCoupon(result.data.coupon_code);
        }
        return result as ApiResponse;
      }

      const formData = new FormData();
      formData.append("coupon_code", normalizedCouponCode);

      const response = await api.post<ApiResponse>(
        "/api/v1/coupon/apply",
        formData,
      );
      return response.data;
    },
    onSuccess: (data) => {
      toast.dismiss();
      if (data.success) {
        toast.success(i18n.t("cart:couponApplied"));
        queryClient.invalidateQueries({ queryKey: ["cart"] });
      } else {
        console.log("[Coupon Apply API Result - success:false]", data);
        toast.error(data.message || i18n.t("cart:couponError"));
      }
    },
    onError: (error: AxiosError<ApiResponse>) => {
      console.log("[Coupon Apply API Error]", {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      toast.dismiss();
      toast.error(
        error.response?.data?.message || i18n.t("cart:couponError"),
      );
    },
  });
}

export function useRemoveCoupon() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("token") || Cookies.get("token")
          : null;

      if (!token) {
        setGuestCoupon(null);
        return { success: true, status: 200, message: "", data: null, paginate: null } as ApiResponse;
      }

      const response = await api.delete<ApiResponse>("/api/v1/coupon/remove");
      return response.data;
    },
    onSuccess: () => {
      toast.dismiss();
      toast.success(i18n.t("cart:couponRemoved"));
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

