"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  Box,
  Building2,
  Calendar,
  Check,
  ChevronsUpDown,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Send,
  Settings,
  Sun,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import type { AuthUser } from "@/lib/auth";
import { HEADQUARTERS_ID } from "@/components/agent-city";
import type { StrapiAgentRecord } from "@/lib/strapi-agents";
import type { StrapiHeadquartersRecord } from "@/lib/strapi-headquarters";
import { CityView } from "./city-view";
import styles from "./dashboard.module.css";

type DashboardSection =
  | "city"
  | "posted"
  | "calendar"
  | "agents"
  | "accounts"
  | "settings";

interface NavItem {
  id: Exclude<DashboardSection, "settings">;
  label: string;
  icon: LucideIcon;
  description: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "city",
    label: "City",
    icon: Building2,
    description: "Explore and manage your isometric Creator City workspace.",
  },
  {
    id: "posted",
    label: "Posted",
    icon: Send,
    description: "Review published posts and recent content activity.",
  },
  {
    id: "calendar",
    label: "Calendar",
    icon: Calendar,
    description: "Plan upcoming content schedules and campaign milestones.",
  },
  {
    id: "agents",
    label: "Agents",
    icon: Bot,
    description: "Manage AI agents assigned to your headquarters.",
  },
  {
    id: "accounts",
    label: "Accounts",
    icon: Users,
    description: "Connect and organize your creator social accounts.",
  },
];

interface DashboardClientProps {
  user: AuthUser;
  headquarters: StrapiHeadquartersRecord;
  headquartersList?: StrapiHeadquartersRecord[];
  initialAgents?: StrapiAgentRecord[];
}

function getUserInitials(user: AuthUser): string {
  const source = (user.name || user.email || "U").trim();
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function DashboardClient({
  user,
  headquarters,
  headquartersList,
  initialAgents = [],
}: DashboardClientProps) {
  const router = useRouter();
  const availableHeadquarters = useMemo(
    () =>
      headquartersList && headquartersList.length > 0
        ? headquartersList
        : [headquarters],
    [headquarters, headquartersList]
  );

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<DashboardSection>("city");
  const [selectedHqId, setSelectedHqId] = useState(headquarters.id);
  const [hqMenuOpen, setHqMenuOpen] = useState(false);
  const [isNight, setIsNight] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [agentsList, setAgentsList] = useState<StrapiAgentRecord[]>(initialAgents);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(
    HEADQUARTERS_ID
  );

  const hqDropdownRef = useRef<HTMLDivElement>(null);

  const selectedHq = useMemo(
    () =>
      availableHeadquarters.find((hq) => hq.id === selectedHqId) ??
      availableHeadquarters[0],
    [availableHeadquarters, selectedHqId]
  );

  useEffect(() => {
    if (!hqMenuOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        hqDropdownRef.current &&
        !hqDropdownRef.current.contains(event.target as Node)
      ) {
        setHqMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setHqMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [hqMenuOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const activeMeta = useMemo(() => {
    if (activeSection === "settings") {
      return {
        label: "Settings",
        description: "Manage your workspace preferences and account session.",
      };
    }
    return (
      NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0]
    );
  }, [activeSection]);

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
    } finally {
      router.push("/sign-in");
      router.refresh();
    }
  }

  const displayName = user.name || user.email.split("@")[0] || "Creator";
  const initials = getUserInitials(user);
  const hqInitial = (selectedHq.name.trim()[0] || "H").toUpperCase();

  return (
    <div className={styles.shell} data-theme={isNight ? "night" : "day"}>
      {mobileMenuOpen && (
        <div
          className={styles.mobileBackdrop}
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={styles.sidebar}
        data-collapsed={isCollapsed ? "true" : "false"}
        data-mobile-open={mobileMenuOpen ? "true" : "false"}
        aria-label="Dashboard navigation"
      >
        <div className={styles.sidebarTop}>
          <div className={styles.brandRow}>
            <Link
              href="/"
              className={styles.brand}
              title={isCollapsed ? "Creator City" : undefined}
              aria-label="Creator City"
              onClick={() => setMobileMenuOpen(false)}
            >
              <span className={styles.brandIcon} aria-hidden="true">
                <Box size={16} />
              </span>
              <span className={styles.brandName}>Creator City</span>
            </Link>

            <button
              type="button"
              className={styles.mobileCloseButton}
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
            >
              <X size={16} />
            </button>
          </div>

          <div className={styles.hqSelector} ref={hqDropdownRef}>
            <button
              type="button"
              className={styles.hqButton}
              onClick={() => setHqMenuOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={hqMenuOpen}
              aria-label={`Select headquarters: ${selectedHq.name}`}
              title={isCollapsed ? `HQ: ${selectedHq.name}` : undefined}
            >
              <span className={styles.hqAvatar} aria-hidden="true">
                {hqInitial}
              </span>
              {!isCollapsed && (
                <>
                  <span className={styles.hqText}>
                    <span className={styles.hqLabel}>Headquarters</span>
                    <span className={styles.hqName}>{selectedHq.name}</span>
                  </span>
                  <ChevronsUpDown
                    size={15}
                    className={styles.hqChevron}
                    aria-hidden="true"
                  />
                </>
              )}
              {isCollapsed && (
                <span className={styles.mobileOnlyText}>
                  <span className={styles.hqText}>
                    <span className={styles.hqLabel}>Headquarters</span>
                    <span className={styles.hqName}>{selectedHq.name}</span>
                  </span>
                  <ChevronsUpDown
                    size={15}
                    className={styles.hqChevron}
                    aria-hidden="true"
                  />
                </span>
              )}
            </button>

            {hqMenuOpen && (
              <div
                className={styles.hqMenu}
                role="listbox"
                aria-label="Headquarters list"
              >
                <div className={styles.hqMenuHeader}>Select headquarters</div>
                {availableHeadquarters.map((hq) => {
                  const isSelected = hq.id === selectedHq.id;
                  return (
                    <button
                      key={hq.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`${styles.hqOption} ${
                        isSelected ? styles.hqOptionActive : ""
                      }`}
                      onClick={() => {
                        setSelectedHqId(hq.id);
                        setHqMenuOpen(false);
                      }}
                    >
                      <span className={styles.hqOptionText}>
                        <span className={styles.hqOptionName}>{hq.name}</span>
                        <span className={styles.hqOptionMeta}>
                          {hq.style} · Level {hq.height}
                        </span>
                      </span>
                      {isSelected && (
                        <Check
                          size={14}
                          className={styles.hqOptionCheck}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <nav className={styles.nav} aria-label="Main menu">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`${styles.navItem} ${
                  isActive ? styles.navItemActive : ""
                }`}
                onClick={() => {
                  setActiveSection(item.id);
                  setMobileMenuOpen(false);
                }}
                aria-current={isActive ? "page" : undefined}
                aria-label={item.label}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon size={18} className={styles.navIcon} aria-hidden="true" />
                <span className={styles.navLabel}>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className={styles.sidebarFooter}>
          <button
            type="button"
            className={`${styles.navItem} ${
              activeSection === "settings" ? styles.navItemActive : ""
            }`}
            onClick={() => {
              setActiveSection("settings");
              setMobileMenuOpen(false);
            }}
            aria-current={activeSection === "settings" ? "page" : undefined}
            aria-label="Settings"
            title={isCollapsed ? "Settings" : undefined}
          >
            <Settings size={18} className={styles.navIcon} aria-hidden="true" />
            <span className={styles.navLabel}>Settings</span>
          </button>

          <div
            className={styles.userRow}
            title={isCollapsed ? `${displayName} (${user.email})` : undefined}
          >
            <span className={styles.avatar} aria-hidden="true">
              {user.image && !avatarError ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.image}
                  alt=""
                  referrerPolicy="no-referrer"
                  className={styles.avatarImage}
                  onError={() => setAvatarError(true)}
                />
              ) : (
                initials
              )}
            </span>
            <div className={styles.userMeta}>
              <span className={styles.userName}>{displayName}</span>
              <span className={styles.userEmail}>{user.email}</span>
            </div>
          </div>
        </div>
      </aside>

      <div className={styles.mainArea}>
        <header className={styles.header}>
          <div className={styles.headerTitleGroup}>
            <button
              type="button"
              className={styles.collapseButton}
              onClick={() => setIsCollapsed((prev) => !prev)}
              aria-expanded={!isCollapsed}
              aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {isCollapsed ? (
                <PanelLeftOpen size={16} />
              ) : (
                <PanelLeftClose size={16} />
              )}
            </button>
            <button
              type="button"
              className={styles.mobileMenuButton}
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              <Menu size={18} />
            </button>
            <h1 className={styles.pageTitle}>{activeMeta.label}</h1>
            <span className={styles.hqBadge}>
              <Building2 size={14} aria-hidden="true" />
              <span className={styles.hqBadgeText}>{selectedHq.name}</span>
            </span>
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.actionButton}
              onClick={() => setIsNight((prev) => !prev)}
              aria-pressed={isNight}
            >
              {isNight ? <Sun size={14} /> : <Moon size={14} />}
              <span>{isNight ? "Day" : "Night"}</span>
            </button>
            <button
              type="button"
              className={styles.actionButton}
              onClick={handleSignOut}
              disabled={isSigningOut}
            >
              <LogOut size={14} />
              <span>{isSigningOut ? "Signing out..." : "Sign out"}</span>
            </button>
          </div>
        </header>

        <main className={styles.content}>
          {activeSection === "city" ? (
            <CityView
              headquarters={selectedHq}
              agentsList={agentsList}
              isNight={isNight}
              selectedBuildingId={selectedBuildingId}
              onSelectBuildingId={setSelectedBuildingId}
              onAgentCreated={(created) =>
                setAgentsList((prev) => [...prev, created])
              }
              onAgentUpdated={(updated) =>
                setAgentsList((prev) =>
                  prev.map((a) =>
                    a.documentId === updated.documentId ? updated : a
                  )
                )
              }
              onAgentDeleted={(documentId) =>
                setAgentsList((prev) =>
                  prev.filter((a) => a.documentId !== documentId)
                )
              }
            />
          ) : (
            <section className={styles.sectionPanel}>
              <div className={styles.sectionCard}>
                <h2 className={styles.sectionHeading}>{activeMeta.label}</h2>
                <p className={styles.sectionDescription}>
                  {activeMeta.description}
                </p>

                {activeSection === "agents" ? (
                  <div className={styles.settingsList}>
                    {agentsList.length === 0 ? (
                      <div className={styles.emptyState}>
                        No agents yet. Open the City view to add your first AI agent.
                      </div>
                    ) : (
                      agentsList.map((agent) => (
                        <div key={agent.documentId} className={styles.settingsRow}>
                          <div>
                            <div className={styles.settingsLabel}>
                              {agent.name} · {agent.role}
                            </div>
                            <div className={styles.settingsSub}>
                              Status: {agent.status} ({agent.progress}%)
                              {agent.currentTask ? ` — ${agent.currentTask}` : ""}
                            </div>
                          </div>
                          <button
                            type="button"
                            className={styles.actionButton}
                            onClick={() => {
                              setSelectedBuildingId(`agent-${agent.documentId}`);
                              setActiveSection("city");
                            }}
                          >
                            <Building2 size={14} />
                            <span>View in City</span>
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                ) : activeSection === "settings" ? (
                  <div className={styles.settingsList}>
                    <div className={styles.settingsRow}>
                      <div>
                        <div className={styles.settingsLabel}>Appearance</div>
                        <div className={styles.settingsSub}>
                          Switch between day and night mode for your dashboard.
                        </div>
                      </div>
                      <button
                        type="button"
                        className={styles.actionButton}
                        onClick={() => setIsNight((prev) => !prev)}
                        aria-pressed={isNight}
                      >
                        {isNight ? <Sun size={14} /> : <Moon size={14} />}
                        <span>{isNight ? "Switch to Day" : "Switch to Night"}</span>
                      </button>
                    </div>

                    <div className={styles.settingsRow}>
                      <div>
                        <div className={styles.settingsLabel}>Signed in as</div>
                        <div className={styles.settingsSub}>{user.email}</div>
                      </div>
                      <button
                        type="button"
                        className={styles.actionButton}
                        onClick={handleSignOut}
                        disabled={isSigningOut}
                      >
                        <LogOut size={14} />
                        <span>{isSigningOut ? "Signing out..." : "Sign out"}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className={styles.emptyState}>
                    Active headquarters: <strong>{selectedHq.name}</strong> (
                    {selectedHq.style} · Level {selectedHq.height})
                  </div>
                )}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
