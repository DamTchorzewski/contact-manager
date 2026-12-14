import { Cake, Globe, Mail, MapPin, Pencil, Phone, Star, StickyNote, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router";
import { Avatar } from "@/components/Avatar";
import { Button, ButtonLink } from "@/components/Button";
import { PageHeader } from "@/components/PageHeader";
import { setFavorite } from "@/db/contacts";
import { displayName } from "@/domain/contact";
import { formatPhone, telHref } from "@/domain/phone";
import { safeHttpUrl } from "@/lib/url";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { NotFoundPage } from "@/app/NotFoundPage";
import { deleteWithUndo } from "./actions";
import { useContact } from "./useContacts";

export function ContactDetailPage() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const region = useAppSelector((s) => s.settings.region);
  const contact = useContact(id);

  if (contact === undefined) return null;
  if (contact === null) return <NotFoundPage />;

  const name = displayName(contact);
  const subtitle = [contact.jobTitle, contact.company].filter(Boolean).join(" · ");
  const b = contact.birthday;
  const birthday = b
    ? new Intl.DateTimeFormat(i18n.language, {
        day: "numeric",
        month: "long",
        ...(b.year ? { year: "numeric" } : {}),
        timeZone: "UTC",
      }).format(Date.UTC(b.year ?? 2000, b.month - 1, b.day))
    : null;

  return (
    <article className="max-w-2xl">
      <div className="mb-2 flex items-center gap-4">
        <Avatar id={contact.id} contact={contact} size="lg" />
        <div className="min-w-0">
          <PageHeader title={name} />
          {subtitle ? <p className="-mt-3 text-muted">{subtitle}</p> : null}
          {contact.nickname ? <p className="text-sm text-muted">“{contact.nickname}”</p> : null}
        </div>
      </div>

      <div className="my-5 flex flex-wrap gap-2">
        <ButtonLink to={`/contacts/${contact.id}/edit`} variant="primary">
          <Pencil aria-hidden="true" className="size-4" />
          {t("contacts.edit")}
        </ButtonLink>
        <Button
          aria-pressed={contact.favorite === 1}
          onClick={() => void setFavorite(contact.id, contact.favorite !== 1)}
        >
          <Star
            aria-hidden="true"
            className={contact.favorite === 1 ? "size-4 fill-current" : "size-4"}
          />
          {t("contacts.favorite")}
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            void deleteWithUndo(dispatch, [contact.id]).then(() => navigate("/contacts"));
          }}
        >
          <Trash2 aria-hidden="true" className="size-4" />
          {t("contacts.delete")}
        </Button>
      </div>

      <dl className="divide-y divide-line rounded-2xl border border-line bg-card">
        {contact.phones.map((p, i) => (
          <Item key={`p${i}`} icon={<Phone />} label={p.label ?? t(`phoneType.${p.type}`)}>
            <a href={telHref(p)} className="font-medium tabular-nums hover:text-accent">
              {formatPhone(p, region)}
            </a>
            {p.e164 ? null : (
              <span className="ml-2 text-sm text-muted">{t("editor.phoneUnknown")}</span>
            )}
          </Item>
        ))}
        {contact.emails.map((e, i) => (
          <Item key={`e${i}`} icon={<Mail />} label={t(`emailType.${e.type}`)}>
            <a href={`mailto:${e.address}`} className="font-medium break-all hover:text-accent">
              {e.address}
            </a>
          </Item>
        ))}
        {contact.addresses.map((a, i) => (
          <Item key={`a${i}`} icon={<MapPin />} label={t(`addressType.${a.type}`)}>
            <address className="not-italic">
              {[a.street, [a.postalCode, a.city].filter(Boolean).join(" "), a.region, a.country]
                .filter(Boolean)
                .map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
            </address>
          </Item>
        ))}
        {contact.website ? (
          <Item icon={<Globe />} label={t("editor.website")}>
            <a
              href={safeHttpUrl(contact.website) ?? undefined}
              rel="noopener noreferrer"
              target="_blank"
              className="font-medium break-all hover:text-accent"
            >
              {contact.website}
            </a>
          </Item>
        ) : null}
        {birthday ? (
          <Item icon={<Cake />} label={t("editor.birthday")}>
            {birthday}
          </Item>
        ) : null}
        {contact.notes ? (
          <Item icon={<StickyNote />} label={t("editor.notes")}>
            <p className="whitespace-pre-line">{contact.notes}</p>
          </Item>
        ) : null}
      </dl>
    </article>
  );
}

function Item({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 px-5 py-3.5">
      <span aria-hidden="true" className="mt-0.5 text-muted [&>svg]:size-5">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</dt>
        <dd className="mt-0.5">{children}</dd>
      </div>
    </div>
  );
}
