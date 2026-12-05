import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { ApiResponse } from "@/types/api";

export interface PaymentGateway {
  slug: string;
  name: string;
  logo: string | null;
  is_default: boolean;
}

/**
 * Payment methods enabled in the dashboard. A gateway that is switched off
 * there never reaches the checkout page.
 */
export function usePaymentGateways() {
  return useQuery<PaymentGateway[]>({
    queryKey: ["payment-gateways"],
    queryFn: async () => {
      const response = await api.get<ApiResponse<PaymentGateway[]>>(
        "/api/v1/payment-gateways",
      );
      return response.data?.data ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
}
