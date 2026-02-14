import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";

interface PlanContextValue {
  plan: any | null;
  refetchPlan: () => void;
  setPlan:any;
  isLoading:boolean;
}

const PlanContext = createContext<PlanContextValue | undefined>(undefined);

export const PlanProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [plan, setPlan] = useState<any | null>(null);

  const { data, refetch,isLoading} = useQuery({
    queryKey: ["/api/checkplan", user?.workplaceId],
    queryFn: async () => {
      const res = await fetch(`/api/checkplan?workplaceId=${user?.workplaceId}`);
      if (!res.ok) throw new Error("Failed to fetch plan");
      return res.json();
    },
    enabled: !!user &&  user?.role !== "super_admin" && !!user?.workplaceId, // Only fetch manually
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (data) {
      setPlan(data);
    }
  }, [data]);

  // Auto-fetch plan after login/signup
  useEffect(() => {
    if (user?.workplaceId) {
      refetch();
    }
  }, [user?.workplaceId]);

  return (
    <PlanContext.Provider value={{ plan, refetchPlan: refetch, setPlan, isLoading }}>
      {children}
    </PlanContext.Provider>
  );
};

export const usePlan = () => {
  const ctx = useContext(PlanContext);
  if (!ctx) throw new Error("usePlan must be used inside PlanProvider");
  return ctx;
};
