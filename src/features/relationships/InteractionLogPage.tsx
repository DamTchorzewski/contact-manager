import { History } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { sortTimeline, type Interaction } from "@/domain/interaction";
import { useContacts } from "@/features/contacts/useContacts";
import { InteractionDialog } from "./InteractionDialog";
import { Timeline } from "./Timeline";
import { useAllInteractions } from "./useInteractions";

/** `/interactions`: everyone's log in one timeline, newest first; entries of deleted contacts are left out. */
export function InteractionLogPage() {
  const { t } = useTranslation();
  const contacts = useContacts();
  const interactions = useAllInteractions();
  const [editing, setEditing] = useState<Interaction | null>(null);

  const byId = useMemo(() => new Map((contacts ?? []).map((c) => [c.id, c])), [contacts]);
  const items = useMemo(
    () => sortTimeline((interactions ?? []).filter((i) => byId.has(i.contactId))),
    [interactions, byId],
  );
  if (!contacts || !interactions) return null;

  return (
    <div className="max-w-3xl">
      <PageHeader title={t("timeline.pageTitle")} />
      <p className="-mt-2 mb-5 text-muted">{t("timeline.pageIntro")}</p>
      {items.length === 0 ? (
        <EmptyState
          title={t("timeline.emptyTitle")}
          body={t("timeline.emptyBody")}
          icon={<History aria-hidden="true" className="size-6" />}
        />
      ) : (
        <Timeline items={items} onEdit={setEditing} contacts={byId} />
      )}
      {editing ? (
        <InteractionDialog
          contactId={editing.contactId}
          editing={editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  );
}
