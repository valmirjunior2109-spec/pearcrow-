"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { callApi } from "@/lib/account-client";
import { ConfirmDialog } from "./kit";

export function DeleteAccountDialog({ db, onClose }: { db: SupabaseClient; onClose: () => void }) {
  return (
    <ConfirmDialog
      title="Delete your account?"
      confirm="Delete account"
      action={() => callApi(db, "/api/account", "DELETE")}
      onDone={async () => {
        await db.auth.signOut({ scope: "local" });
        // a full load on purpose: nothing of the deleted agency stays in memory
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/");
      }}
      onClose={onClose}
    >
      Your plan is canceled, and your agency and everything in it are deleted right away. It can&apos;t be undone. Export your data first if you need it.
    </ConfirmDialog>
  );
}
