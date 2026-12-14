import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";
import { db } from "@/db/db";

/** A blob URL for a stored photo, revoked when the photo changes or the avatar unmounts. */
export function useAvatarUrl(avatarId: string | undefined): string | undefined {
  const blob = useLiveQuery(
    async () => (avatarId ? (await db.avatars.get(avatarId))?.blob : undefined),
    [avatarId],
  );
  return useObjectUrl(blob);
}

/** `URL.createObjectURL` for a blob, kept in step with it and revoked afterwards. */
export function useObjectUrl(blob: Blob | undefined): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    // the URL is an outside resource bound to the blob, so it is made and revoked here
    setUrl(blob ? URL.createObjectURL(blob) : undefined);
  }, [blob]);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  return url;
}
