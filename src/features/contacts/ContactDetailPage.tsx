import {
  AtSign,
  Cake,
  Globe,
  Mail,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Star,
  StickyNote,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router";
import { Avatar } from "@/components/Avatar";
import { Button, ButtonLink } from "@/components/Button";
import { buttonClass } from "@/components/buttonClass";
import { Card } from "@/components/Card";
import { CopyButton } from "@/components/CopyButton";
import { setFavorite } from "@/db/contacts";
import { displayName } from "@/domain/contact";
import { addressLine, googleMapsUrl, openStreetMapUrl } from "@/domain/maps";
import { countryOf, flagOf, formatPhone, telHref } from "@/domain/phone";
import { socialLink } from "@/domain/social";
import { GroupChip } from "@/features/groups/GroupChip";
import { ShareCard } from "@/features/exchange/ShareCard";
import { InsightsCard } from "@/features/relationships/InsightsCard";
import { InteractionDialog } from "@/features/relationships/InteractionDialog";
import { KeepInTouchCard } from "@/features/relationships/KeepInTouchCard";
import { Timeline } from "@/features/relationships/Timeline";
import { useTimeline } from "@/features/relationships/useInteractions";
import { findDuplicates } from "@/domain/duplicates";
import type { Interaction } from "@/domain/interaction";
import { useGroups } from "@/features/groups/useGroups";
import { safeHttpUrl } from "@/lib/url";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { NotFoundPage } from "@/app/NotFoundPage";
import { deleteWithUndo } from "./actions";
import { useContact, useContacts } from "./useContacts";

export function ContactDetailPage() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const region = useAppSelector((s) => s.settings.region);
  const contact = useContact(id);
  const groups = useGroups();
  const all = useContacts();
  const timeline = useTimeline(id);
  const [editing, setEditing] = useState<Interaction | "new" | null>(null);

  const duplicates = useMemo(() => {
    if (!all || !id) return [];
    return findDuplicates(all).find((g) => g.contacts.some((c) => c.id === id))?.contacts ?? [];
  }, [all, id]);

  if (contact === undefined) return null;
  if (contact === null) return <NotFoundPage />;

  const name = displayName(contact);
  const subtitle = [contact.jobTitle, contact.company].filter(Boolean).join(" · ");
  const place = contact.addresses[0]
    ? [contact.addresses[0].city, contact.addresses[0].country].filter(Boolean).join(", ")
    : "";
  const introducer = contact.introducedById
    ? all?.find((c) => c.id === contact.introducedById)
    : undefined;
  const firstPhone = contact.phones[0];
  const firstEmail = contact.emails[0];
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
    <article className="grid max-w-[100rem] gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] 2xl:grid-cols-[minmax(0,1fr)_26rem]">
      <div className="grid min-w-0 content-start gap-5">
        <Card>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <span className="w-fit rounded-full bg-gradient-to-br from-accent to-ring p-[3px]">
              <span className="block rounded-full bg-card p-1">
                <Avatar id={contact.id} contact={contact} size="lg" />
              </span>
            </span>
            <div className="min-w-0">
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{name}</h1>
              {subtitle ? <p className="mt-1 text-lg text-muted">{subtitle}</p> : null}
              {contact.nickname ? <p className="text-sm text-muted">“{contact.nickname}”</p> : null}
              {place ? (
                <p className="mt-1 flex items-center gap-1.5 text-muted">
                  <MapPin aria-hidden="true" className="size-4" />
                  {place}
                </p>
              ) : null}
              {contact.groupIds.length && groups ? (
                <ul aria-label={t("editor.groups")} className="mt-3 flex flex-wrap gap-1.5">
                  {groups
                    .filter((g) => contact.groupIds.includes(g.id))
                    .map((g) => (
                      <li key={g.id}>
                        <GroupChip group={g} />
                      </li>
                    ))}
                </ul>
              ) : null}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {firstPhone ? (
              <span className="inline-flex items-center rounded-xl border border-line bg-sunken/50 pl-1">
                <a
                  href={telHref(firstPhone)}
                  aria-label={`${t("detail.call")} ${formatPhone(firstPhone, region)}`}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2.5 font-medium tabular-nums hover:text-accent"
                >
                  <Phone aria-hidden="true" className="size-4" />
                  {formatPhone(firstPhone, region)}
                </a>
                <CopyButton
                  value={firstPhone.e164 ?? firstPhone.raw}
                  label={formatPhone(firstPhone, region)}
                />
              </span>
            ) : null}
            {firstEmail ? (
              <span className="inline-flex min-w-0 items-center rounded-xl border border-line bg-sunken/50 pl-1">
                <a
                  href={`mailto:${firstEmail.address}`}
                  aria-label={`${t("detail.write")} ${firstEmail.address}`}
                  className="inline-flex min-h-10 min-w-0 items-center gap-2 rounded-lg px-2.5 font-medium hover:text-accent"
                >
                  <Mail aria-hidden="true" className="size-4 shrink-0" />
                  <span className="truncate">{firstEmail.address}</span>
                </a>
                <CopyButton value={firstEmail.address} label={firstEmail.address} />
              </span>
            ) : null}
            {firstPhone ? (
              <a
                href={`sms:${firstPhone.e164 ?? firstPhone.raw}`}
                aria-label={t("detail.sms")}
                title={t("detail.sms")}
                className={buttonClass("secondary", "px-3")}
              >
                <MessageSquare aria-hidden="true" className="size-4" />
              </a>
            ) : null}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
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
        </Card>

        <KeepInTouchCard
          contact={contact}
          lastOn={timeline?.[0]?.on}
          onLog={() => setEditing("new")}
        />

        {timeline ? (
          <Timeline items={timeline} onAdd={() => setEditing("new")} onEdit={setEditing} />
        ) : null}

        <dl
          aria-label={t("detail.details")}
          className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-card"
        >
          {contact.phones.map((p, i) => {
            const country = countryOf(p.e164);
            const shown = formatPhone(p, region);
            return (
              <Item
                key={`p${i}`}
                icon={<Phone />}
                label={p.label ?? t(`phoneType.${p.type}`)}
                action={<CopyButton value={p.e164 ?? p.raw} label={shown} />}
              >
                {country ? (
                  <span role="img" aria-label={country} className="mr-2">
                    {flagOf(country)}
                  </span>
                ) : null}
                <a href={telHref(p)} className="font-medium tabular-nums hover:text-accent">
                  {shown}
                </a>
                {p.e164 ? null : (
                  <span className="ml-2 text-sm text-muted">{t("editor.phoneUnknown")}</span>
                )}
              </Item>
            );
          })}
          {contact.emails.map((e, i) => (
            <Item
              key={`e${i}`}
              icon={<Mail />}
              label={t(`emailType.${e.type}`)}
              action={<CopyButton value={e.address} label={e.address} />}
            >
              <a href={`mailto:${e.address}`} className="font-medium break-all hover:text-accent">
                {e.address}
              </a>
            </Item>
          ))}
          {contact.addresses.map((a, i) => (
            <Item
              key={`a${i}`}
              icon={<MapPin />}
              label={t(`addressType.${a.type}`)}
              action={<CopyButton value={addressLine(a)} label={t("detail.address")} />}
            >
              <address className="not-italic">
                {[a.street, [a.postalCode, a.city].filter(Boolean).join(" "), a.region, a.country]
                  .filter(Boolean)
                  .map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
              </address>
              <p className="mt-1 flex flex-wrap gap-x-4 text-sm">
                <a
                  href={googleMapsUrl(a)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent underline-offset-2 hover:underline"
                >
                  {t("detail.googleMaps")}
                </a>
                <a
                  href={openStreetMapUrl(a)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent underline-offset-2 hover:underline"
                >
                  {t("detail.openStreetMap")}
                </a>
              </p>
            </Item>
          ))}
          {contact.socials.map((text, i) => {
            const link = socialLink(text);
            return (
              <Item key={`s${i}`} icon={<AtSign />} label={link.service || t("editor.social")}>
                {link.href ? (
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium break-all hover:text-accent"
                  >
                    {link.handle}
                  </a>
                ) : (
                  <span className="break-all">{link.handle}</span>
                )}
              </Item>
            );
          })}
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
        </dl>
      </div>

      <aside aria-label={t("detail.side")} className="grid min-w-0 content-start gap-5">
        {duplicates.length > 1 ? (
          <Card id="merge" tone="accent" title={t("duplicates.hintTitle")} icon={<TriangleAlert />}>
            <p className="font-semibold">
              {t("duplicates.hintBody", { count: duplicates.length })}
            </p>
            <ul className="mt-2 grid gap-1 text-sm">
              {duplicates.map((d) => (
                <li key={d.id} className="flex items-center gap-2">
                  <Avatar id={d.id} contact={d} />
                  <span className="truncate">
                    {displayName(d)}
                    {d.phones[0] ? ` (${formatPhone(d.phones[0], region)})` : ""}
                  </span>
                </li>
              ))}
            </ul>
            <ButtonLink to="/duplicates" variant="primary" className="mt-4 w-full">
              {t("duplicates.hintAction")}
            </ButtonLink>
          </Card>
        ) : null}
        <ShareCard id={contact.id} name={name} updatedAt={contact.updatedAt} />
        <InsightsCard contact={contact} items={timeline ?? []} introducer={introducer} />
        {contact.notes ? (
          <Card id="notes" title={t("detail.privateNotes")} icon={<StickyNote />}>
            <p className="whitespace-pre-line">{contact.notes}</p>
          </Card>
        ) : null}
      </aside>

      <InteractionDialog
        contactId={contact.id}
        editing={editing}
        onClose={() => setEditing(null)}
      />
    </article>
  );
}

function Item({
  icon,
  label,
  children,
  action,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex gap-4 px-5 py-3.5">
      <span aria-hidden="true" className="mt-0.5 text-muted [&>svg]:size-5">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <dt className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</dt>
        <dd className="mt-0.5 flex items-start justify-between gap-2">
          <div className="min-w-0">{children}</div>
          {action}
        </dd>
      </div>
    </div>
  );
}
