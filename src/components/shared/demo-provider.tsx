import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getAuthToken, restoreSession } from "@/services/auth";
import { demoService, hydrateDemo } from "@/services/demo";
import type { User } from "@/services/types";

export function DemoProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    const hydrate = async () => {
      hydrateDemo();
      let data = await demoService.read();

      if (!getAuthToken()) {
        if (data.session) {
          data = await demoService.update((draft) => {
            draft.session = null;
          });
        }
      } else {
        let user: User | null = null;
        let failed = false;

        try {
          user = await restoreSession();
        } catch {
          failed = true;
        }

        if (user) {
          data = await demoService.update((draft) => {
            draft.session = user;
          });
        } else if (!failed && data.session) {
          data = await demoService.update((draft) => {
            draft.session = null;
          });
        }
      }

      if (active) {
        qc.setQueryData(["demo"], data);
        setReady(true);
      }
    };

    void hydrate();

    return () => {
      active = false;
    };
  }, [qc]);

  if (!ready) {
    return (
      <div className="demo-loading" role="status" aria-label="Carregando loja">
        <span />
      </div>
    );
  }

  return children;
}
