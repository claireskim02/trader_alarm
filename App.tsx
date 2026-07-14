import React, { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  View
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { evaluateRules } from "./src/lib/rules";
import { getMarketSnapshot } from "./src/services/marketData";
import { AlarmRule, MarketSnapshot, WatchSymbol } from "./src/types";

const watchedSymbols: WatchSymbol[] = [
  { symbol: "ES", name: "S&P 500 E-mini", source: "simulated" },
  { symbol: "NQ", name: "Nasdaq 100 E-mini", source: "simulated" },
  { symbol: "RTY", name: "Russell 2000 E-mini", source: "simulated" },
  { symbol: "BTC", name: "Bitcoin", source: "simulated" }
];

const initialRules: AlarmRule[] = [
  {
    id: "es-drop",
    symbol: "ES",
    direction: "down",
    thresholdPercent: 1,
    action: "wake_early",
    wakeOffsetMinutes: 60,
    enabled: true
  },
  {
    id: "nq-surge",
    symbol: "NQ",
    direction: "either",
    thresholdPercent: 1.5,
    action: "wake_now",
    wakeOffsetMinutes: 0,
    enabled: true
  }
];

export default function App() {
  const [wakeTime, setWakeTime] = useState("07:00");
  const [rules, setRules] = useState<AlarmRule[]>(initialRules);
  const [snapshot, setSnapshot] = useState<MarketSnapshot | null>(null);
  const [selectedTab, setSelectedTab] = useState<"dashboard" | "rules" | "alarm" | "history">("dashboard");

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      const nextSnapshot = await getMarketSnapshot(watchedSymbols);
      if (mounted) {
        setSnapshot(nextSnapshot);
      }
    };

    load();
    const timer = setInterval(load, 8000);

    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  const triggeredRules = useMemo(() => {
    if (!snapshot) {
      return [];
    }

    return evaluateRules(rules, snapshot);
  }, [rules, snapshot]);

  const riskLevel = triggeredRules.length > 0 ? "Wake condition active" : "Quiet overnight";
  const nextWake = triggeredRules.find((rule) => rule.action === "wake_now")
    ? "Now"
    : triggeredRules.find((rule) => rule.action === "wake_early")
      ? applyWakeOffset(wakeTime, Math.max(...triggeredRules.map((rule) => rule.wakeOffsetMinutes)))
      : wakeTime;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.shell}>
        <View style={styles.header}>
          <View>
            <Text style={styles.appName}>LowTide</Text>
            <Text style={styles.subtitle}>Overnight trader alarm</Text>
          </View>
          <View style={styles.statusPill}>
            <View style={[styles.statusDot, triggeredRules.length > 0 && styles.statusDotAlert]} />
            <Text style={styles.statusText}>{snapshot ? "Live sim" : "Loading"}</Text>
          </View>
        </View>

        <ScrollView style={styles.content} contentContainerStyle={styles.contentInner}>
          {selectedTab === "dashboard" && (
            <Dashboard
              snapshot={snapshot}
              riskLevel={riskLevel}
              nextWake={nextWake}
              triggeredRules={triggeredRules}
            />
          )}

          {selectedTab === "rules" && (
            <Rules rules={rules} setRules={setRules} />
          )}

          {selectedTab === "alarm" && (
            <Alarm wakeTime={wakeTime} setWakeTime={setWakeTime} />
          )}

          {selectedTab === "history" && (
            <History triggeredRules={triggeredRules} snapshot={snapshot} />
          )}
        </ScrollView>

        <View style={styles.tabs}>
          <TabButton icon="speedometer-outline" label="Market" active={selectedTab === "dashboard"} onPress={() => setSelectedTab("dashboard")} />
          <TabButton icon="options-outline" label="Rules" active={selectedTab === "rules"} onPress={() => setSelectedTab("rules")} />
          <TabButton icon="alarm-outline" label="Alarm" active={selectedTab === "alarm"} onPress={() => setSelectedTab("alarm")} />
          <TabButton icon="time-outline" label="History" active={selectedTab === "history"} onPress={() => setSelectedTab("history")} />
        </View>
      </View>
    </SafeAreaView>
  );
}

function Dashboard({
  snapshot,
  riskLevel,
  nextWake,
  triggeredRules
}: {
  snapshot: MarketSnapshot | null;
  riskLevel: string;
  nextWake: string;
  triggeredRules: AlarmRule[];
}) {
  return (
    <View style={styles.screen}>
      <View style={styles.heroPanel}>
        <Text style={styles.panelLabel}>Current status</Text>
        <Text style={styles.heroTitle}>{riskLevel}</Text>
        <View style={styles.heroGrid}>
          <Metric label="Next wake" value={nextWake} />
          <Metric label="Triggered" value={String(triggeredRules.length)} />
        </View>
      </View>

      <Text style={styles.sectionTitle}>Watchlist</Text>
      <View style={styles.list}>
        {(snapshot?.quotes ?? []).map((quote) => (
          <View key={quote.symbol} style={styles.quoteRow}>
            <View>
              <Text style={styles.symbol}>{quote.symbol}</Text>
              <Text style={styles.quoteName}>{quote.name}</Text>
            </View>
            <View style={styles.quoteValues}>
              <Text style={styles.price}>{quote.price.toLocaleString()}</Text>
              <Text style={[styles.change, quote.changePercent < 0 ? styles.negative : styles.positive]}>
                {quote.changePercent > 0 ? "+" : ""}
                {quote.changePercent.toFixed(2)}%
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function Rules({
  rules,
  setRules
}: {
  rules: AlarmRule[];
  setRules: React.Dispatch<React.SetStateAction<AlarmRule[]>>;
}) {
  return (
    <View style={styles.screen}>
      <Text style={styles.sectionTitle}>Alarm rules</Text>
      <View style={styles.list}>
        {rules.map((rule) => (
          <View key={rule.id} style={styles.ruleRow}>
            <View style={styles.ruleCopy}>
              <Text style={styles.ruleTitle}>
                {rule.symbol} {rule.direction} {rule.thresholdPercent}%
              </Text>
              <Text style={styles.ruleDetail}>
                {rule.action === "wake_now" ? "Wake immediately" : `Wake ${rule.wakeOffsetMinutes} minutes early`}
              </Text>
            </View>
            <Switch
              value={rule.enabled}
              onValueChange={(enabled) =>
                setRules((current) =>
                  current.map((item) => item.id === rule.id ? { ...item, enabled } : item)
                )
              }
            />
          </View>
        ))}
      </View>
    </View>
  );
}

function Alarm({
  wakeTime,
  setWakeTime
}: {
  wakeTime: string;
  setWakeTime: (wakeTime: string) => void;
}) {
  const presets = ["06:00", "06:30", "07:00", "07:30", "08:00"];

  return (
    <View style={styles.screen}>
      <View style={styles.heroPanel}>
        <Text style={styles.panelLabel}>Base alarm</Text>
        <Text style={styles.heroTitle}>{wakeTime}</Text>
        <Text style={styles.panelBody}>Rules can move this earlier when overnight markets hit your thresholds.</Text>
      </View>

      <Text style={styles.sectionTitle}>Presets</Text>
      <View style={styles.presetGrid}>
        {presets.map((preset) => (
          <Pressable
            key={preset}
            style={[styles.presetButton, wakeTime === preset && styles.presetButtonActive]}
            onPress={() => setWakeTime(preset)}
          >
            <Text style={[styles.presetText, wakeTime === preset && styles.presetTextActive]}>{preset}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function History({
  triggeredRules,
  snapshot
}: {
  triggeredRules: AlarmRule[];
  snapshot: MarketSnapshot | null;
}) {
  return (
    <View style={styles.screen}>
      <Text style={styles.sectionTitle}>Trigger log</Text>
      <View style={styles.list}>
        {triggeredRules.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="checkmark-circle-outline" size={28} color="#6ee7b7" />
            <Text style={styles.emptyTitle}>No active wake events</Text>
            <Text style={styles.emptyBody}>The app is monitoring rules against the current market snapshot.</Text>
          </View>
        ) : (
          triggeredRules.map((rule) => (
            <View key={rule.id} style={styles.ruleRow}>
              <View>
                <Text style={styles.ruleTitle}>{rule.symbol} rule triggered</Text>
                <Text style={styles.ruleDetail}>{snapshot?.timestamp.toLocaleTimeString()}</Text>
              </View>
              <Ionicons name="notifications-outline" size={22} color="#fda4af" />
            </View>
          ))
        )}
      </View>
    </View>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

function TabButton({
  icon,
  label,
  active,
  onPress
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable style={[styles.tabButton, active && styles.tabButtonActive]} onPress={onPress}>
      <Ionicons name={icon} size={22} color={active ? "#0f172a" : "#94a3b8"} />
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
    </Pressable>
  );
}

function applyWakeOffset(wakeTime: string, offsetMinutes: number) {
  const [hour, minute] = wakeTime.split(":").map(Number);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  date.setMinutes(date.getMinutes() - offsetMinutes);

  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#111827"
  },
  shell: {
    flex: 1,
    backgroundColor: "#111827"
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  appName: {
    color: "#f8fafc",
    fontSize: 28,
    fontWeight: "800"
  },
  subtitle: {
    color: "#94a3b8",
    fontSize: 14,
    marginTop: 2
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#1f2937",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#38bdf8"
  },
  statusDotAlert: {
    backgroundColor: "#fb7185"
  },
  statusText: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "700"
  },
  content: {
    flex: 1
  },
  contentInner: {
    padding: 20,
    paddingBottom: 110
  },
  screen: {
    gap: 18
  },
  heroPanel: {
    backgroundColor: "#f8fafc",
    borderRadius: 8,
    padding: 18,
    gap: 14
  },
  panelLabel: {
    color: "#64748b",
    fontWeight: "800",
    textTransform: "uppercase",
    fontSize: 12
  },
  heroTitle: {
    color: "#0f172a",
    fontSize: 30,
    fontWeight: "900"
  },
  panelBody: {
    color: "#475569",
    fontSize: 15,
    lineHeight: 21
  },
  heroGrid: {
    flexDirection: "row",
    gap: 10
  },
  metric: {
    flex: 1,
    backgroundColor: "#e2e8f0",
    borderRadius: 8,
    padding: 12
  },
  metricLabel: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: "700"
  },
  metricValue: {
    color: "#0f172a",
    fontSize: 20,
    fontWeight: "900",
    marginTop: 4
  },
  sectionTitle: {
    color: "#e5e7eb",
    fontSize: 18,
    fontWeight: "800"
  },
  list: {
    gap: 10
  },
  quoteRow: {
    backgroundColor: "#1f2937",
    borderRadius: 8,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  symbol: {
    color: "#f8fafc",
    fontSize: 18,
    fontWeight: "900"
  },
  quoteName: {
    color: "#94a3b8",
    fontSize: 13,
    marginTop: 3
  },
  quoteValues: {
    alignItems: "flex-end"
  },
  price: {
    color: "#f8fafc",
    fontSize: 18,
    fontWeight: "800"
  },
  change: {
    fontSize: 13,
    fontWeight: "800",
    marginTop: 3
  },
  positive: {
    color: "#6ee7b7"
  },
  negative: {
    color: "#fda4af"
  },
  ruleRow: {
    minHeight: 72,
    backgroundColor: "#1f2937",
    borderRadius: 8,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  ruleCopy: {
    flex: 1,
    paddingRight: 12
  },
  ruleTitle: {
    color: "#f8fafc",
    fontSize: 16,
    fontWeight: "800"
  },
  ruleDetail: {
    color: "#94a3b8",
    fontSize: 13,
    marginTop: 4
  },
  presetGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  presetButton: {
    width: "30%",
    minWidth: 96,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    backgroundColor: "#1f2937",
    borderWidth: 1,
    borderColor: "#334155"
  },
  presetButtonActive: {
    backgroundColor: "#f8fafc",
    borderColor: "#f8fafc"
  },
  presetText: {
    color: "#cbd5e1",
    fontWeight: "900"
  },
  presetTextActive: {
    color: "#0f172a"
  },
  emptyState: {
    alignItems: "center",
    backgroundColor: "#1f2937",
    borderRadius: 8,
    padding: 24,
    gap: 8
  },
  emptyTitle: {
    color: "#f8fafc",
    fontWeight: "900",
    fontSize: 16
  },
  emptyBody: {
    color: "#94a3b8",
    textAlign: "center",
    lineHeight: 20
  },
  tabs: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 12,
    backgroundColor: "#020617",
    borderRadius: 8,
    padding: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#1f2937"
  },
  tabButton: {
    flex: 1,
    minHeight: 58,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    gap: 4
  },
  tabButtonActive: {
    backgroundColor: "#e5e7eb"
  },
  tabLabel: {
    color: "#94a3b8",
    fontSize: 11,
    fontWeight: "800"
  },
  tabLabelActive: {
    color: "#0f172a"
  }
});
