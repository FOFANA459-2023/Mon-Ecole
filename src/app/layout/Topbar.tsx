import { Check, Languages, LogOut, Menu, Monitor, Moon, Sun, UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { YearSwitcher } from "@/features/academics/YearSwitcher";
import { NotificationsBell } from "@/features/notifications/NotificationsBell";
import { SearchCommand } from "@/features/search/SearchCommand";
import { api } from "@/lib/api/client";
import type { Language } from "@/lib/api/types";
import { useAuth, useIsStudent } from "@/lib/auth/context";
import { initials } from "@/lib/format";
import { SUPPORTED_LANGUAGES } from "@/lib/i18n";
import { useTheme, type Theme } from "@/lib/theme";

function useChangeLanguage() {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  return (language: Language) => {
    void i18n.changeLanguage(language);
    if (user) void api.patch("/me/", { language }).catch(() => undefined);
  };
}

export function LanguageMenu() {
  const { t, i18n } = useTranslation();
  const change = useChangeLanguage();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" aria-label={t("common.language")}>
          <Languages />
          <span className="uppercase">{i18n.language}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {SUPPORTED_LANGUAGES.map((lng) => (
          <DropdownMenuItem key={lng} onSelect={() => change(lng)}>
            {t(`languages.${lng}`)}
            {i18n.language === lng && <Check className="ml-auto size-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ThemeMenu() {
  const { t } = useTranslation();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const options: { value: Theme; label: string; icon: typeof Sun }[] = [
    { value: "light", label: t("common.themeLight"), icon: Sun },
    { value: "dark", label: t("common.themeDark"), icon: Moon },
    { value: "system", label: t("common.themeSystem"), icon: Monitor },
  ];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("common.theme")}>
          {resolvedTheme === "dark" ? <Moon /> : <Sun />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {options.map((option) => (
          <DropdownMenuItem key={option.value} onSelect={() => setTheme(option.value)}>
            <option.icon /> {option.label}
            {theme === option.value && <Check className="ml-auto size-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu() {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const changeLanguage = useChangeLanguage();
  const student = useIsStudent();
  const navigate = useNavigate();
  if (!user) return null;
  // Whoever signs in next on this computer starts from their own dashboard, not from this person's page.
  const signOut = () => logout().then(() => navigate("/login", { replace: true }));
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-9 gap-2 px-1.5" aria-label={user.full_name}>
          <Avatar className="size-7">
            <AvatarFallback className="bg-primary text-primary-foreground text-xs">
              {initials(user.full_name)}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-40 truncate text-sm font-medium md:inline">{user.full_name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate font-medium">{user.full_name}</p>
          <p className="text-muted-foreground truncate text-xs">{student ? user.username : user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/account">
            <UserRound /> {t("nav.account")}
          </Link>
        </DropdownMenuItem>
        {/* On a phone the top bar has no room for these two. */}
        {SUPPORTED_LANGUAGES.filter((lng) => lng !== i18n.language).map((lng) => (
          <DropdownMenuItem key={lng} className="sm:hidden" onSelect={() => changeLanguage(lng)}>
            <Languages /> {t(`languages.${lng}`)}
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem className="sm:hidden" onSelect={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
          {resolvedTheme === "dark" ? <Sun /> : <Moon />}{" "}
          {t(resolvedTheme === "dark" ? "common.themeLight" : "common.themeDark")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()}>
          <LogOut /> {t("nav.logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useTranslation();
  // School members get notifications; the platform owner, who is not a member, has none.
  const { membership } = useAuth();
  // The year switcher and the search look through the school's records: not for students.
  const student = useIsStudent();
  return (
    <header className="bg-background/85 supports-[backdrop-filter]:bg-background/70 sticky top-0 z-30 flex h-14 items-center gap-2 border-b px-4 backdrop-blur sm:px-6 lg:px-8">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onOpenMenu} aria-label={t("nav.menu")}>
        <Menu />
      </Button>
      {membership && !student && <YearSwitcher />}
      {!student && <SearchCommand />}
      <div className="flex-1" />
      {membership && <NotificationsBell />}
      <div className="hidden items-center gap-2 sm:flex">
        <LanguageMenu />
        <ThemeMenu />
      </div>
      <UserMenu />
    </header>
  );
}
