"use client";

import {
  ArrowCounterClockwise,
  Bell,
  CaretRight,
  CurrencyCircleDollar,
  ListPlus,
  ShareNetwork,
  Storefront,
  Wallet,
  type Icon,
} from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ScreenSkeleton } from "@/components/layout/ScreenSkeleton";
import { Badge } from "@/components/ui/Chip";
import { SectionHeading } from "@/components/ui/Surface";
import { Switch } from "@/components/ui/Switch";
import { initials } from "@/lib/format";
import { setPreference } from "@/store/actions";
import { StoreGate, useAppState } from "@/store/hooks";
import {
  CurrencySheet,
  EditProfileSheet,
  FavoriteMarketsSheet,
  ResetDataSheet,
  ShareListSheet,
  StaplesSheet,
} from "./ProfileSheets";

export function ProfileScreen() {
  return (
    <StoreGate
      fallback={
        <>
          <PageHeader title="Profile" large />
          <ScreenSkeleton blocks={[170, 200, 90, 140]} />
        </>
      }
    >
      <Profile />
    </StoreGate>
  );
}

type SheetKind = "none" | "profile" | "markets" | "staples" | "currency" | "share" | "reset";

function Profile() {
  const { profile, preferences } = useAppState();
  const [sheet, setSheet] = useState<SheetKind>("none");
  const close = () => setSheet("none");

  return (
    <>
      <PageHeader title="Profile" large />
      <main className="flex flex-col gap-6 px-4 pb-6">
        <section className="flex flex-col items-center rounded-2xl bg-surface px-4 py-6 text-center">
          <span className="flex size-20 items-center justify-center rounded-full bg-primary-soft text-2xl font-bold text-primary-strong">
            {initials(profile.name)}
          </span>
          <h2 className="mt-3 text-lg font-bold">{profile.name}</h2>
          <p className="text-sm text-muted">{profile.email}</p>
          <button
            type="button"
            onClick={() => setSheet("profile")}
            className="mt-3 text-sm font-semibold text-primary-strong"
          >
            Edit Profile
          </button>
        </section>

        <Group title="Shopping preferences">
          <Row
            icon={Storefront}
            title="Favorite Markets"
            subtitle="Shown first when you plan a trip"
            onClick={() => setSheet("markets")}
          />
          <Row
            icon={ListPlus}
            title="Manage Quick Add Staples"
            subtitle="Items you add to most trips"
            onClick={() => setSheet("staples")}
          />
          <Row
            icon={CurrencyCircleDollar}
            title="Currency & Region"
            subtitle={`Prices shown in ${preferences.currency}`}
            onClick={() => setSheet("currency")}
          />
        </Group>

        <Group title="Household & sharing">
          <Row
            icon={ShareNetwork}
            title="Share Lists"
            subtitle="Send your active list to family"
            badge={<Badge tone="success">New</Badge>}
            onClick={() => setSheet("share")}
          />
        </Group>

        <Group title="Notifications & reminders">
          <ToggleRow
            icon={Bell}
            title="Market Day Reminders"
            subtitle="Get a nudge on your cheapest shopping day"
            checked={preferences.marketDayReminders}
            onChange={(v) => setPreference("marketDayReminders", v)}
          />
          <ToggleRow
            icon={Wallet}
            title="Budget Alerts"
            subtitle="Warn me when a trip nears its budget"
            checked={preferences.budgetAlerts}
            onChange={(v) => setPreference("budgetAlerts", v)}
          />
        </Group>

        <Group title="Data">
          <Row
            icon={ArrowCounterClockwise}
            title="Reset demo data"
            subtitle="Restore the sample trips and prices"
            onClick={() => setSheet("reset")}
          />
        </Group>
      </main>

      <EditProfileSheet open={sheet === "profile"} onClose={close} />
      <FavoriteMarketsSheet open={sheet === "markets"} onClose={close} />
      <StaplesSheet open={sheet === "staples"} onClose={close} />
      <CurrencySheet open={sheet === "currency"} onClose={close} />
      <ShareListSheet open={sheet === "share"} onClose={close} />
      <ResetDataSheet open={sheet === "reset"} onClose={close} />
    </>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <SectionHeading className="px-1">{title}</SectionHeading>
      <ul className="flex flex-col overflow-hidden rounded-2xl bg-surface">{children}</ul>
    </section>
  );
}

function RowIcon({ icon: IconComponent }: { icon: Icon }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-strong">
      <IconComponent size={20} />
    </span>
  );
}

function Row({
  icon,
  title,
  subtitle,
  badge,
  onClick,
}: {
  icon: Icon;
  title: string;
  subtitle: string;
  badge?: ReactNode;
  onClick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-subtle/60"
      >
        <RowIcon icon={icon} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-[15px] font-semibold">
            {title} {badge}
          </span>
          <span className="block truncate text-xs text-muted">{subtitle}</span>
        </span>
        <CaretRight size={16} className="text-muted" />
      </button>
    </li>
  );
}

function ToggleRow({
  icon,
  title,
  subtitle,
  checked,
  onChange,
}: {
  icon: Icon;
  title: string;
  subtitle: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <li className="flex items-center gap-3 px-4 py-3.5">
      <RowIcon icon={icon} />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="block text-xs text-muted">{subtitle}</span>
      </span>
      <Switch checked={checked} onChange={onChange} label={title} />
    </li>
  );
}
