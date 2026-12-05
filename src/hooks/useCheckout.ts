import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { ApiResponse } from "@/types/api";
import { clearGuestCart } from "@/hooks/useCart";

export interface CheckoutData {
  payment_gateway: "paymob" | "fawry" | "cod" | string;
  notes?: string;
  idempotency_key: string;
  address_id: number;
}

export interface GuestCheckoutData {
  payment_gateway: string;
  notes?: string;
  name: string;
  email: string;
  phone: string;
  city_id: string;
  address_details: string;
  postal_code: string;
  coupon_code?: string;
  items: { product_id: number; product_variant_id?: number | null; quantity: number }[];
}

export function useCheckout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CheckoutData) => {
      const payload: Record<string, any> = {
        payment_method: data.payment_gateway,
        payment_gateway: data.payment_gateway,
        idempotency_key: data.idempotency_key,
      };

      if (data.notes && data.notes.trim()) {
        payload.notes = data.notes.trim();
      }

      payload.address_id = data.address_id;

      try {
        const response = await api.post<ApiResponse>(
          "/api/v1/checkout",
          payload,
          {
            headers: {
              "Idempotency-Key": data.idempotency_key,
            },
          },
        );
        return response.data;
      } catch (error: any) {
        console.error("[useCheckout] API Error Details:", {
          status: error.response?.status,
          data: error.response?.data,
          payload
        });
        throw error;
      }
    },
    onSuccess: (data) => {
      if (data.success) {
        queryClient.invalidateQueries({ queryKey: ["cart"] });
        queryClient.invalidateQueries({ queryKey: ["orders"] });
      }
    },
  });
}

/**
 * Checkout without an account. The server creates the order from the guest's
 * details and the items of the cart kept in the browser.
 */
export function useGuestCheckout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: GuestCheckoutData) => {
      const payload = {
        ...data,
        notes: data.notes?.trim() || undefined,
        name: data.name.trim(),
        email: data.email.trim(),
        address_details: data.address_details.trim(),
        postal_code: data.postal_code.trim(),
      };
      const response = await api.post<ApiResponse>(
        "/api/v1/guest-checkout",
        payload,
      );
      return response.data;
    },
    onSuccess: (data) => {
      if (data.success) {
        clearGuestCart();
        queryClient.invalidateQueries({ queryKey: ["cart"] });
      }
    },
  });
}
