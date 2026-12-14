import { Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Avatar } from "@/components/Avatar";
import { setFavorite } from "@/db/contacts";
import type { Contact } from "@/domain/contact";
import { listName, type NameOrder } from "@/domain/contactList";
import { formatPhone } from "@/domain/phone";
import { cn } from "@/lib/cn";

interface ContactRowProps {
  contact: Contact;
  order: NameOrder;
  region: string;
}

export function ContactRow({ contact, order, region }: ContactRowProps) {
  const { t } = useTranslation();
  const name = listName(contact, order);
  const firstPhone = contact.phones[0];
  const subtitle =
    contact.company ?? (firstPhone ? formatPhone(firstPhone, region) : contact.emails[0]?.address);
  return (
    <li className="group relative flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-card">
      <Avatar id={contact.id} contact={contact} />
      <div className="min-w-0 flex-1">
        <Link
          to={`/contacts/${contact.id}`}
          className="block truncate font-medium after:absolute after:inset-0 after:rounded-xl"
        >
          {name}
        </Link>
        {subtitle ? <p className="truncate text-sm text-muted">{subtitle}</p> : null}
      </div>
      <button
        type="button"
        aria-pressed={contact.favorite === 1}
        aria-label={t("contacts.favoriteOf", { name })}
        onClick={() => void setFavorite(contact.id, contact.favorite !== 1)}
        className={cn(
          "relative z-10 grid size-10 place-items-center rounded-full transition-colors",
          contact.favorite === 1 ? "text-accent" : "text-muted hover:text-ink",
        )}
      >
        <Star
          aria-hidden="true"
          className={cn("size-5", contact.favorite === 1 && "fill-current")}
        />
      </button>
    </li>
  );
}
