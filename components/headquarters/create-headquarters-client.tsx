"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import {
  AudioLines,
  Box,
  Check,
  FileText,
  Image as ImageIcon,
  Loader2,
  Moon,
  Play,
  Rocket,
  Search,
  Sparkles,
  Sun,
} from "lucide-react";
import {
  buildingIcons,
  HeadquartersBuilding,
  headquartersPresets,
  headquartersStyles,
  headquartersThemes,
  headquartersTints,
  HEADQUARTERS_ID,
  type HeadquartersSpec,
} from "@/components/agent-city";
import type {
  HeadquartersHeight,
  HeadquartersIcon,
  HeadquartersStyle,
  HeadquartersTheme,
  HeadquartersTint,
} from "@/lib/strapi-headquarters";
import styles from "./create-headquarters.module.css";

interface CreateHeadquartersClientProps {
  userName?: string | null;
  userEmail: string;
}

const STYLE_META: Record<
  HeadquartersStyle,
  { label: string; description: string }
> = {
  empire: { label: "Empire", description: "Classic Art Deco spire" },
  crown: { label: "Crown", description: "Tiered modern citadel" },
  twin: { label: "Twin", description: "Dual linked towers" },
};

const THEME_META: Record<HeadquartersTheme, { label: string; swatch: string }> =
{
  gold: { label: "Gold", swatch: "#e5b84b" },
  lavender: { label: "Lavender", swatch: "#9472cb" },
  mint: { label: "Mint", swatch: "#63bca4" },
  peach: { label: "Peach", swatch: "#efa47c" },
  sky: { label: "Sky", swatch: "#79a8e9" },
  rose: { label: "Rose", swatch: "#d986ac" },
  white: { label: "White", swatch: "#d7dce5" },
};

const TINT_META: Record<HeadquartersTint, { label: string; swatch: string }> = {
  warm: { label: "Warm", swatch: "#fbbf24" },
  blue: { label: "Blue", swatch: "#60a5fa" },
  teal: { label: "Teal", swatch: "#2dd4bf" },
  clear: { label: "Clear", swatch: "#e2e8f0" },
};

const ICON_META: Record<
  HeadquartersIcon,
  { label: string; Icon: typeof Sparkles }
> = {
  sparkle: { label: "Sparkle", Icon: Sparkles },
  rocket: { label: "Rocket", Icon: Rocket },
  search: { label: "Research", Icon: Search },
  doc: { label: "Writer", Icon: FileText },
  wave: { label: "Voice", Icon: AudioLines },
  play: { label: "Video", Icon: Play },
  image: { label: "Visual", Icon: ImageIcon },
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function findClosestColorKey<K extends string>(
  hex: string,
  keys: readonly K[],
  meta: Record<K, { swatch: string }>
): K {
  const [r1, g1, b1] = hexToRgb(hex);
  let bestKey = keys[0];
  let bestDist = Infinity;

  for (const key of keys) {
    const [r2, g2, b2] = hexToRgb(meta[key].swatch);
    const dist = (r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      bestKey = key;
    }
  }
  return bestKey;
}

export function CreateHeadquartersClient({
  userName,
  userEmail,
}: CreateHeadquartersClientProps) {
  const router = useRouter();
  const [name, setName] = useState("Creator HQ");
  const [style, setStyle] = useState<HeadquartersStyle>("empire");
  const [theme, setTheme] = useState<HeadquartersTheme>("gold");
  const [tint, setTint] = useState<HeadquartersTint>("warm");
  const [icon, setIcon] = useState<HeadquartersIcon>("sparkle");
  const [height, setHeight] = useState<HeadquartersHeight>(2);
  const [spire, setSpire] = useState(true);
  const [trees, setTrees] = useState(true);
  const [isNight, setIsNight] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewSpec: HeadquartersSpec = {
    id: HEADQUARTERS_ID,
    name: name.trim() || "Creator HQ",
    type: "skyscraper",
    x: 290,
    y: 290,
    style,
    theme,
    height,
    tint,
    icon,
    spire,
    trees,
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Please enter a name for your headquarters.");
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/headquarters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          style,
          theme,
          height,
          tint,
          icon,
          spire,
          trees,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!res.ok) {
        setError(
          data?.error || "Could not create headquarters. Please try again."
        );
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while saving headquarters. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className={styles.shell} data-theme={isNight ? "night" : "day"}>
      <header className={styles.topBar}>
        <Link href="/" className={styles.brand}>
          <span className={styles.brandIcon} aria-hidden="true">
            <Box size={16} />
          </span>
          <span className={styles.brandName}>Creator City</span>
        </Link>

        <div className={styles.topActions}>
          <span className={styles.userChip}>{userName || userEmail}</span>
          <button
            type="button"
            className={styles.themeToggle}
            onClick={() => setIsNight((prev) => !prev)}
            aria-pressed={isNight}
          >
            {isNight ? <Sun size={14} /> : <Moon size={14} />}
            <span>{isNight ? "Day" : "Night"}</span>
          </button>
        </div>
      </header>

      <main className={styles.layout}>
        <section className={styles.formColumn}>
          <div className={styles.eyebrowPill}>First-time setup</div>
          <h1 className={styles.heading}>
            Build your <span className={styles.gradientWord}>Headquarters</span>
          </h1>
          <p className={styles.subtitle}>
            Every Content Creator City begins with one permanent headquarters.
            Choose its 3D architecture, colors, and signature details.
          </p>

          {error && (
            <div role="alert" className={styles.alert}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className={styles.form}>
            {/* Name */}
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <label htmlFor="hq-name" className={styles.label}>
                  Headquarters Name
                </label>
                <span className={styles.hint}>{name.length}/32</span>
              </div>
              <input
                id="hq-name"
                type="text"
                required
                maxLength={32}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Creator Studio HQ"
                className={styles.input}
              />
            </div>

            {/* 3D Design Grid */}
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <span className={styles.label}>3D Headquarters Design</span>
                <span className={styles.hint}>Select an architecture</span>
              </div>
              <div
                className={styles.designGrid}
                role="group"
                aria-label="3D Headquarters Design"
              >
                {headquartersStyles.map((designStyle) => {
                  const isSelected = style === designStyle;
                  const meta = STYLE_META[designStyle];
                  const cardSpec: HeadquartersSpec = {
                    ...headquartersPresets[designStyle],
                    id: `hq-card-${designStyle}`,
                    name: `${meta.label} Headquarters`,
                    theme,
                    tint,
                    icon,
                    spire,
                    trees,
                    height: 2,
                  };

                  return (
                    <button
                      key={designStyle}
                      type="button"
                      className={styles.designCard}
                      aria-pressed={isSelected}
                      onClick={() => setStyle(designStyle)}
                    >
                      {isSelected && (
                        <span className={styles.selectedCheck} aria-hidden="true">
                          <Check size={12} />
                        </span>
                      )}
                      <div className={styles.designPreview}>
                        <HeadquartersBuilding
                          building={cardSpec}
                          night={isNight}
                        />
                      </div>
                      <span className={styles.designTitle}>{meta.label}</span>
                      <span className={styles.designDesc}>
                        {meta.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Icon Selection */}
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <span className={styles.label}>Headquarters Emblem</span>
                <span className={styles.hint}>Displayed on your tower</span>
              </div>
              <div
                className={styles.iconGrid}
                role="group"
                aria-label="Headquarters Emblem"
              >
                {buildingIcons.map((iconKey) => {
                  const { label, Icon } = ICON_META[iconKey];
                  return (
                    <button
                      key={iconKey}
                      type="button"
                      className={styles.iconButton}
                      aria-pressed={icon === iconKey}
                      onClick={() => setIcon(iconKey)}
                    >
                      <Icon size={16} aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Colors: Building Palette */}
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <span className={styles.label}>Building Color</span>
                <span className={styles.hint}>{THEME_META[theme].label}</span>
              </div>
              <div
                className={styles.colorRow}
                role="group"
                aria-label="Building Color"
              >
                {headquartersThemes.map((themeKey) => {
                  const { label, swatch } = THEME_META[themeKey];
                  const isSelected = theme === themeKey;
                  return (
                    <button
                      key={themeKey}
                      type="button"
                      title={label}
                      aria-label={`${label} building color`}
                      aria-pressed={isSelected}
                      className={`${styles.colorCircle} ${
                        themeKey === "white" ? styles.colorCircleLight : ""
                      }`}
                      style={{ backgroundColor: swatch }}
                      onClick={() => setTheme(themeKey)}
                    >
                      {isSelected && <Check size={14} aria-hidden="true" />}
                    </button>
                  );
                })}
                <label className={styles.nativePickerWrap}>
                  <input
                    type="color"
                    aria-label="Custom building color picker"
                    value={THEME_META[theme].swatch}
                    onChange={(e) =>
                      setTheme(
                        findClosestColorKey(
                          e.target.value,
                          headquartersThemes,
                          THEME_META
                        )
                      )
                    }
                    className={styles.nativeColorInput}
                  />
                  <span>Pick</span>
                </label>
              </div>
            </div>

            {/* Colors: Glass Tint */}
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <span className={styles.label}>Glass Tint</span>
                <span className={styles.hint}>{TINT_META[tint].label}</span>
              </div>
              <div
                className={styles.colorRow}
                role="group"
                aria-label="Glass Tint"
              >
                {headquartersTints.map((tintKey) => {
                  const { label, swatch } = TINT_META[tintKey];
                  const isSelected = tint === tintKey;
                  return (
                    <button
                      key={tintKey}
                      type="button"
                      title={label}
                      aria-label={`${label} glass tint`}
                      aria-pressed={isSelected}
                      className={`${styles.colorCircle} ${
                        tintKey === "clear" ? styles.colorCircleLight : ""
                      }`}
                      style={{ backgroundColor: swatch }}
                      onClick={() => setTint(tintKey)}
                    >
                      {isSelected && <Check size={14} aria-hidden="true" />}
                    </button>
                  );
                })}
                <label className={styles.nativePickerWrap}>
                  <input
                    type="color"
                    aria-label="Custom glass tint color picker"
                    value={TINT_META[tint].swatch}
                    onChange={(e) =>
                      setTint(
                        findClosestColorKey(
                          e.target.value,
                          headquartersTints,
                          TINT_META
                        )
                      )
                    }
                    className={styles.nativeColorInput}
                  />
                  <span>Pick</span>
                </label>
              </div>
            </div>

            {/* Additional Options */}
            <div className={styles.optionsGrid}>
              <div className={styles.section}>
                <span className={styles.label}>Tower Height</span>
                <div
                  className={styles.heightPills}
                  role="group"
                  aria-label="Tower Height"
                >
                  {([1, 2, 3, 4, 5] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      className={styles.pillButton}
                      aria-pressed={height === lvl}
                      onClick={() => setHeight(lvl)}
                    >
                      L{lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.section}>
                <span className={styles.label}>Architectural Details</span>
                <div className={styles.togglesRow}>
                  <label className={styles.toggleLabel}>
                    <input
                      type="checkbox"
                      checked={spire}
                      onChange={(e) => setSpire(e.target.checked)}
                    />
                    <span>Rooftop Spire</span>
                  </label>
                  <label className={styles.toggleLabel}>
                    <input
                      type="checkbox"
                      checked={trees}
                      onChange={(e) => setTrees(e.target.checked)}
                    />
                    <span>Landscaping</span>
                  </label>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className={styles.submitButton}
              disabled={isSubmitting || !name.trim()}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className={styles.spinner} />
                  <span>Creating Headquarters...</span>
                </>
              ) : (
                <span>Create Headquarters</span>
              )}
            </button>
          </form>
        </section>

        {/* Live 3D Preview */}
        <aside className={styles.previewColumn} aria-label="Live 3D Preview">
          <div className={styles.showcase}>
            <div className={styles.celestialOrb} aria-hidden="true" />
            <div className={styles.showcaseTop}>
              <span className={styles.statusPill}>
                Live 3D Preview
              </span>
            </div>

            <div className={styles.previewStage}>
              <HeadquartersBuilding building={previewSpec} night={isNight} />
            </div>

            <div className={styles.summaryCard}>
              <h2 className={styles.summaryTitle}>
                {name.trim() || "Creator HQ"}
              </h2>
              <div className={styles.summaryMeta}>
                <span className={styles.metaTag}>
                  {STYLE_META[style].label} Design
                </span>
                <span className={styles.metaTag}>
                  {THEME_META[theme].label} · {TINT_META[tint].label} Glass
                </span>
                <span className={styles.metaTag}>Height L{height}</span>
                {spire && <span className={styles.metaTag}>Spire</span>}
                {trees && <span className={styles.metaTag}>Landscaping</span>}
              </div>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
