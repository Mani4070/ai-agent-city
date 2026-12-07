"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Calendar,
  CheckCircle2,
  CircleDot,
  Eye,
  FileText,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  Users,
} from "lucide-react";
import {
  AddAgentDialog,
  AgentBuilding,
  AgentCity,
  HEADQUARTERS_ID,
  HeadquartersBuilding,
  nextOfficePosition,
  type CityConfig,
  type CityLink,
  type HeadquartersSpec,
  type NewAgentDraft,
} from "@/components/agent-city";
import {
  buildCityFromStrapiAgents,
  mapStrapiStatusToAgentStatus,
  type StrapiAgentRecord,
} from "@/lib/strapi-agents";
import type { StrapiHeadquartersRecord } from "@/lib/strapi-headquarters";
import styles from "./city-view.module.css";

interface CityViewProps {
  headquarters: StrapiHeadquartersRecord;
  agentsList: StrapiAgentRecord[];
  isNight: boolean;
  selectedBuildingId: string | null;
  onSelectBuildingId: (id: string | null) => void;
  onAgentCreated: (agent: StrapiAgentRecord) => void;
  onAgentUpdated: (agent: StrapiAgentRecord) => void;
  onAgentDeleted: (documentId: string) => void;
}

interface ChatMessage {
  id: string;
  sender: "user" | "agent";
  text: string;
}

const STATUS_CARDS = [
  { id: "content", label: "Content Created", icon: FileText },
  { id: "scheduled", label: "Scheduled Posts", icon: Calendar },
  { id: "views", label: "Total Views", icon: Eye },
  { id: "subscribers", label: "Total Subscribers", icon: Users },
] as const;

const WORKFLOW_STEPS = [
  { id: "research", label: "Research" },
  { id: "script", label: "Script" },
  { id: "media", label: "Media" },
  { id: "review", label: "Review" },
  { id: "publish", label: "Publish" },
] as const;

function interiorToStrapiStyle(interior: string | undefined): string {
  switch (interior) {
    case "writer":
      return "script_studio";
    case "voice":
      return "voice_booth";
    case "editing":
      return "video_cinema";
    case "gallery":
      return "media_vault";
    case "publish":
      return "publish_tower";
    case "desk":
    default:
      return "research_lab";
  }
}

export function CityView({
  headquarters,
  agentsList,
  isNight,
  selectedBuildingId,
  onSelectBuildingId,
  onAgentCreated,
  onAgentUpdated,
  onAgentDeleted,
}: CityViewProps) {
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [draftMessage, setDraftMessage] = useState("");
  const [messagesByBuilding, setMessagesByBuilding] = useState<
    Record<string, ChatMessage[]>
  >({});

  const hqSpec: HeadquartersSpec = useMemo(
    () => ({
      id: HEADQUARTERS_ID,
      name: headquarters.name,
      type: "skyscraper",
      x: headquarters.posX,
      y: headquarters.posY,
      style: headquarters.style,
      theme: headquarters.theme,
      height: headquarters.height,
      tint: headquarters.tint,
      icon: headquarters.icon,
      spire: headquarters.spire,
      trees: headquarters.trees,
    }),
    [headquarters]
  );

  const { agents, buildings, agentByBuildingId } = useMemo(
    () => buildCityFromStrapiAgents(hqSpec, agentsList),
    [hqSpec, agentsList]
  );

  const cityConfig: CityConfig = useMemo(() => {
    const links: CityLink[] = buildings
      .filter((b) => b.id !== HEADQUARTERS_ID)
      .map((b) => ({
        id: `road-${b.id}`,
        from: HEADQUARTERS_ID,
        to: b.id,
      }));
    return { buildings, links };
  }, [buildings]);

  const selectedBuilding = useMemo(
    () =>
      cityConfig.buildings.find((b) => b.id === selectedBuildingId) ?? hqSpec,
    [cityConfig.buildings, hqSpec, selectedBuildingId]
  );

  const selectedAgentRecord =
    selectedBuilding.id !== HEADQUARTERS_ID
      ? agentByBuildingId[selectedBuilding.id] ?? null
      : null;

  const activeAgentCount = useMemo(
    () =>
      agentsList.filter(
        (a) => mapStrapiStatusToAgentStatus(a.status) === "working"
      ).length,
    [agentsList]
  );

  const overallProgress = useMemo(() => {
    if (agentsList.length === 0) return 0;
    const total = agentsList.reduce((sum, a) => sum + (a.progress ?? 0), 0);
    return Math.round(total / agentsList.length);
  }, [agentsList]);

  const displayedProgress = selectedAgentRecord
    ? selectedAgentRecord.progress
    : overallProgress;

  const displayedTask = selectedAgentRecord
    ? selectedAgentRecord.currentTask || "No active task"
    : agentsList.length > 0
      ? `${activeAgentCount} of ${agentsList.length} agents active`
      : "No active task";

  const activeChatKey = `${headquarters.id}:${selectedBuilding.id}`;
  const currentMessages = messagesByBuilding[activeChatKey] ?? [];

  async function handleCreateAgent(draft: NewAgentDraft) {
    setActionError(null);
    const pos = nextOfficePosition(cityConfig);
    const payload = {
      name: draft.name,
      role: draft.name,
      instructions: draft.task,
      status: "idle",
      progress: 0,
      currentTask: draft.task,
      style: interiorToStrapiStyle(draft.appearance.interior),
      theme: draft.appearance.theme ?? "lavender",
      tint: draft.appearance.glass === "front" ? "clear" : "warm",
      icon: draft.appearance.icon ?? "sparkle",
      height: draft.appearance.floors ?? 2,
      spire: draft.appearance.roof?.includes("dish") ?? false,
      trees: draft.appearance.trees ?? true,
      posX: Math.round(pos.x),
      posY: Math.round(pos.y),
    };

    try {
      const res = await fetch("/api/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as {
        agent?: StrapiAgentRecord;
        error?: string;
      } | null;

      if (!res.ok || !data?.agent) {
        setActionError(data?.error || "Failed to create agent.");
        return;
      }

      onAgentCreated(data.agent);
      onSelectBuildingId(`agent-${data.agent.documentId}`);
      setAddDialogOpen(false);
    } catch {
      setActionError("Network error while creating agent.");
    }
  }

  async function handleBuildingMove(
    buildingId: string,
    position: { x: number; y: number }
  ) {
    const record = agentByBuildingId[buildingId];
    if (!record) return;

    const posX = Math.round(position.x);
    const posY = Math.round(position.y);
    onAgentUpdated({ ...record, posX, posY });

    try {
      const res = await fetch(
        `/api/agents/${encodeURIComponent(record.documentId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ posX, posY }),
        }
      );
      if (!res.ok) {
        setActionError("Could not save building position.");
      }
    } catch {
      setActionError("Network error while saving building position.");
    }
  }

  async function handleDeleteSelectedAgent() {
    if (!selectedAgentRecord || isDeleting) return;
    setActionError(null);
    setIsDeleting(true);

    try {
      const res = await fetch(
        `/api/agents/${encodeURIComponent(selectedAgentRecord.documentId)}`,
        { method: "DELETE" }
      );
      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!res.ok) {
        setActionError(data?.error || "Failed to delete agent.");
        return;
      }

      onAgentDeleted(selectedAgentRecord.documentId);
      onSelectBuildingId(HEADQUARTERS_ID);
    } catch {
      setActionError("Network error while deleting agent.");
    } finally {
      setIsDeleting(false);
    }
  }

  function handleSendMessage(event: FormEvent) {
    event.preventDefault();
    const trimmed = draftMessage.trim();
    if (!trimmed) return;

    setMessagesByBuilding((prev) => ({
      ...prev,
      [activeChatKey]: [
        ...(prev[activeChatKey] ?? []),
        {
          id: `${Date.now()}-user`,
          sender: "user",
          text: trimmed,
        },
      ],
    }));
    setDraftMessage("");
  }

  const mappedStatus = selectedAgentRecord
    ? mapStrapiStatusToAgentStatus(selectedAgentRecord.status)
    : activeAgentCount > 0
      ? "working"
      : "idle";

  const statusLabel = selectedAgentRecord
    ? selectedAgentRecord.status.charAt(0).toUpperCase() +
      selectedAgentRecord.status.slice(1)
    : activeAgentCount > 0
      ? `${activeAgentCount} active`
      : "Idle";

  return (
    <div className={styles.cityGrid} data-theme={isNight ? "night" : "day"}>
      {/* Left column (~2/3 width) */}
      <section className={styles.leftColumn} aria-label="City overview">
        <div className={styles.cityHeader}>
          <div className={styles.cityTitleRow}>
            <h2 className={styles.cityTitle}>City</h2>
            <span className={styles.cityHqPill}>{headquarters.name}</span>
          </div>

          <button
            type="button"
            className={styles.addAgentBtn}
            onClick={() => setAddDialogOpen(true)}
          >
            <Plus size={15} aria-hidden="true" />
            <span>Add agent</span>
          </button>
        </div>

        {actionError && (
          <div className={styles.errorBanner} role="alert">
            {actionError}
          </div>
        )}

        <div className={styles.statsGrid}>
          {STATUS_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.id} className={styles.statCard}>
                <span className={styles.statIconWrap} aria-hidden="true">
                  <Icon size={16} />
                </span>
                <div className={styles.statBody}>
                  <div className={styles.statLabel}>{card.label}</div>
                  <div className={styles.statValue}>—</div>
                </div>
              </div>
            );
          })}
        </div>

        <div className={styles.canvasCard}>
          <div className={styles.canvasStage}>
            <div className={styles.canvasHint}>
              Drag ground to pan · drag buildings to arrange · select for details
            </div>
            <AgentCity
              config={cityConfig}
              agents={agents}
              selectedBuildingId={selectedBuilding.id}
              onSelectBuilding={(building) => onSelectBuildingId(building.id)}
              onBuildingMove={handleBuildingMove}
              night={isNight}
              className={styles.cityCanvas}
            />
          </div>
        </div>
      </section>

      {/* Right column (~1/3 width) */}
      <aside className={styles.rightColumn} aria-label="Selected building">
        {/* Selected Agent Card */}
        <div className={styles.panelCard}>
          <div className={styles.selectedTopRow}>
            <span className={styles.selectedEyebrow}>
              {selectedAgentRecord ? "SELECTED AGENT" : "HEADQUARTERS"}
            </span>
            {selectedAgentRecord && (
              <button
                type="button"
                className={styles.deleteAgentBtn}
                onClick={handleDeleteSelectedAgent}
                disabled={isDeleting}
                aria-label={`Delete ${selectedAgentRecord.name}`}
              >
                <Trash2 size={12} aria-hidden="true" />
                <span>{isDeleting ? "Removing..." : "Remove"}</span>
              </button>
            )}
          </div>

          <div className={styles.selectedHeader}>
            <div className={styles.selectedPreview}>
              {selectedBuilding.type === "agent" ? (
                <AgentBuilding
                  building={selectedBuilding}
                  status={mappedStatus}
                  night={isNight}
                  className={styles.previewSvg}
                />
              ) : (
                <HeadquartersBuilding
                  building={hqSpec}
                  night={isNight}
                  className={styles.previewSvg}
                />
              )}
            </div>

            <div className={styles.selectedInfo}>
              <h4 className={styles.selectedName}>{selectedBuilding.name}</h4>
              <div className={styles.selectedType}>
                {selectedAgentRecord
                  ? selectedAgentRecord.role
                  : `Headquarters · ${agentsList.length} ${
                      agentsList.length === 1 ? "agent" : "agents"
                    }`}
              </div>
              <span className={styles.statusPill}>
                <span
                  className={`${styles.statusDot} ${
                    mappedStatus === "working"
                      ? styles.statusDotWorking
                      : mappedStatus === "error"
                        ? styles.statusDotError
                        : ""
                  }`}
                  aria-hidden="true"
                />
                <span>{statusLabel}</span>
              </span>
            </div>
          </div>

          {selectedAgentRecord?.instructions && (
            <p className={styles.selectedTaskText}>
              {selectedAgentRecord.instructions}
            </p>
          )}
        </div>

        {/* Current Work Progress */}
        <div className={styles.panelCard}>
          <div className={styles.cardHeaderRow}>
            <h3 className={styles.cardTitle}>Current Work Progress</h3>
            <span className={styles.progressStatusText}>
              {displayedProgress}% · {displayedTask}
            </span>
          </div>

          <div
            className={styles.progressTrack}
            role="progressbar"
            aria-valuenow={displayedProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Current work progress"
          >
            <div
              className={styles.progressFill}
              style={{ width: `${displayedProgress}%` }}
            />
          </div>

          <div className={styles.workflowStepper}>
            {WORKFLOW_STEPS.map((step, index) => {
              const threshold = (index + 1) * 20;
              const isDone = displayedProgress >= threshold;
              return (
                <div key={step.id} className={styles.workflowStep}>
                  <span className={styles.stepNode} aria-hidden="true">
                    {isDone ? (
                      <CheckCircle2 size={14} className={styles.stepIconDone} />
                    ) : (
                      <CircleDot size={14} className={styles.stepIconPending} />
                    )}
                  </span>
                  <span className={styles.stepLabel}>{step.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Agent Chat */}
        <div className={`${styles.panelCard} ${styles.chatCard}`}>
          <div className={styles.chatHeader}>
            <span className={styles.chatIconWrap} aria-hidden="true">
              <MessageSquare size={15} />
            </span>
            <div className={styles.chatHeaderText}>
              <h3 className={styles.cardTitle}>Agent Chat</h3>
              <span className={styles.chatSubtitle}>
                with {selectedBuilding.name}
              </span>
            </div>
          </div>

          <div className={styles.chatMessages}>
            {currentMessages.length === 0 ? (
              <div className={styles.chatEmpty}>
                <MessageSquare
                  size={20}
                  className={styles.chatEmptyIcon}
                  aria-hidden="true"
                />
                <span>
                  Start a conversation with {selectedBuilding.name}.
                </span>
              </div>
            ) : (
              currentMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={
                    msg.sender === "user"
                      ? styles.chatBubbleUser
                      : styles.chatBubbleAgent
                  }
                >
                  {msg.text}
                </div>
              ))
            )}
          </div>

          <form className={styles.chatForm} onSubmit={handleSendMessage}>
            <input
              type="text"
              className={styles.chatInput}
              placeholder={`Message ${selectedBuilding.name}...`}
              value={draftMessage}
              onChange={(e) => setDraftMessage(e.target.value)}
              aria-label={`Message ${selectedBuilding.name}`}
            />
            <button
              type="submit"
              className={styles.chatSendBtn}
              aria-label="Send message"
              disabled={!draftMessage.trim()}
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      </aside>

      <AddAgentDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        onCreate={handleCreateAgent}
        night={isNight}
      />
    </div>
  );
}
