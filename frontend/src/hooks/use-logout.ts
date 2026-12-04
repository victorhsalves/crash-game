import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useCallback } from "react";
import { emptyHomeSearch } from "@/router/search";
import { authService } from "@/services/auth/auth.service";
import { websocketService } from "@/services/websocket/websocket.service";

export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useCallback(async () => {
    queryClient.clear();
    websocketService.disconnect();
    await authService.logout();
    await navigate({ to: "/", search: emptyHomeSearch });
  }, [navigate, queryClient]);
}
