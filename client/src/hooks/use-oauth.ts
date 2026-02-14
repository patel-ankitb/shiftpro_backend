import { useQuery } from "@tanstack/react-query";

interface OAuthStatus {
  google: boolean;
  microsoft: boolean;
}

export function useOAuth() {
  const { data: oauthStatus, isLoading } = useQuery<OAuthStatus>({
    queryKey: ["/api/auth/oauth-status"],
    retry: false,
  });

  const handleGoogleLogin = () => {
    window.location.href = "/api/auth/google";
  };

  const handleMicrosoftLogin = () => {
    window.location.href = "/api/auth/microsoft";
  };

  return {
    oauthStatus,
    isLoading,
    handleGoogleLogin,
    handleMicrosoftLogin,
    isGoogleEnabled: oauthStatus?.google ?? false,
    isMicrosoftEnabled: oauthStatus?.microsoft ?? false,
  };
}