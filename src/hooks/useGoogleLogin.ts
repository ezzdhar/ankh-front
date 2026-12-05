import { useMutation } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { AxiosError } from "axios";
import { toast } from "sonner";
import i18n from "@/i18n";
import { api } from "@/lib/api";
import { ApiErrorResponse } from "@/types/api";
import { useAuth } from "@/providers/AuthProvider";

interface SocialLoginResponse {
  data: {
    token: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    user: any;
  };
  message: string;
}

/**
 * Sends the Google ID token to the API. The server verifies it with Google
 * and returns our own login token, exactly like a normal login.
 */
export function useGoogleLogin() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login: authLogin } = useAuth();

  return useMutation({
    mutationFn: async (idToken: string) => {
      const response = await api.post<SocialLoginResponse>(
        "/api/v1/social-login",
        { provider: "google", id_token: idToken },
      );
      return response.data;
    },
    onSuccess: (data) => {
      if (data.data?.token) {
        // Same as normal login: stores the token and syncs the guest cart
        authLogin(data.data.token, data.data.user);
      }
      toast.success(data.message || i18n.t("success.login"));
      const destination =
        searchParams?.get("from") || searchParams?.get("redirect") || "/";
      router.push(destination);
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      toast.error(
        error.response?.data?.message || i18n.t("auth:social.googleFailed"),
      );
    },
  });
}
