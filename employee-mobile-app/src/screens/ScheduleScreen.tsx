import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  Pressable,
  Dimensions,
  ScrollView,
  PanResponder,
} from "react-native";
import { LinearGradient as ExpoLinearGradient } from 'expo-linear-gradient';
import { FlashList } from "@shopify/flash-list";
import Animated, {
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import moment from "moment-timezone";
import { format, startOfWeek, addDays, addWeeks } from "date-fns";

import { useAuth } from "../contexts/AuthContext";
import ApiService from "../services/ApiService";
import { Shift } from "../types";
import { Console } from "console";
import { Ionicons } from "@expo/vector-icons";

const { height, width } = Dimensions.get("window");
const SHEET_MAX_HEIGHT = height;

/* ================= Shift type color mapping ================= */

const SHIFT_TYPE_COLORS: Record<string, { bg: string; border: string; accent: string }> = {
  blue: { bg: "#eff6ff", border: "#bfdbfe", accent: "#3b82f6" },
  green: { bg: "#ecfdf5", border: "#a7f3d0", accent: "#10b981" },
  yellow: { bg: "#fffbeb", border: "#fde68a", accent: "#f59e0b" },
  red: { bg: "#fef2f2", border: "#fecaca", accent: "#ef4444" },
};

const getShiftCardColors = (shiftType?: any) => {
  if (!shiftType?.color) return SHIFT_TYPE_COLORS.blue;
  if (shiftType.color.includes("green")) return SHIFT_TYPE_COLORS.green;
  if (shiftType.color.includes("yellow")) return SHIFT_TYPE_COLORS.yellow;
  if (shiftType.color.includes("red")) return SHIFT_TYPE_COLORS.red;
  return SHIFT_TYPE_COLORS.blue;
};

export default function ScheduleScreen() {
  const { user } = useAuth();
  const timezone = user.workPlaceTz;

  const [shifts, setShifts] = useState<Shift[]>([]);
  const [weekStart, setWeekStart] = useState(
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const [selectedDate, setSelectedDate] = useState(
    format(new Date(), "yyyy-MM-dd")
  );
  const [activeShift, setActiveShift] = useState<Shift | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  /* ---------------- Load shifts ---------------- */
  const loadShifts = async () => {
    const data = await ApiService.getShifts();
    setShifts(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    loadShifts();
  }, []);

  /* ---------------- Week days ---------------- */
  const weekDays = useMemo(
    () =>
      Array.from({ length: 7 }).map((_, i) =>
        format(addDays(weekStart, i), "yyyy-MM-dd")
      ),
    [weekStart]
  );

  /* ---------------- Day shifts ---------------- */
  const visibleShifts = shifts.filter(
    s =>
      moment(s.startTime)
        .tz(timezone)
        .format("YYYY-MM-DD") === selectedDate
  );

  /* ---------------- Upcoming shift ---------------- */
  const upcomingShift = useMemo(() => {
    const now = moment().tz(timezone);

    return shifts
      .filter(
        s =>
          s.employee?.id === user.employeeId &&
          moment(s.endTime).tz(timezone).isAfter(now)
      )
      .sort(
        (a, b) =>
          moment(a.startTime).valueOf() -
          moment(b.startTime).valueOf()
      )[0];
  }, [shifts, user.employeeId, timezone]);

  /* ---------------- Swipe week ---------------- */
  const panResponder = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 40,
    onPanResponderRelease: (_, g) => {
      if (g.dx < -50) setWeekStart(addWeeks(weekStart, 1));
      if (g.dx > 50) setWeekStart(addWeeks(weekStart, -1));
    },
  });

  /* ---------------- Bottom sheet ---------------- */
  const sheetY = useSharedValue(height);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    if (activeShift) {
      sheetY.value = withTiming(0, { duration: 300 });
      backdropOpacity.value = withTiming(1, { duration: 200 });
    } else {
      sheetY.value = withTiming(height, { duration: 250 });
      backdropOpacity.value = withTiming(0, { duration: 200 });
    }
  }, [activeShift]);

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sheetY.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  /* ---------------- Today ---------------- */
  const goToday = () => {
    const today = new Date();
    setWeekStart(startOfWeek(today, { weekStartsOn: 1 }));
    setSelectedDate(format(today, "yyyy-MM-dd"));
  };

  const getEmptyMessage = () => {
    if (!shifts.length) return "No shifts scheduled yet";
    return "No shifts on this day";
  };

  return (
    <View style={styles.container} {...panResponder.panHandlers}>
      {/* HEADER */}
      <ExpoLinearGradient
        colors={['#3b82f6', '#2563eb', '#1d4ed8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.title}>Schedule</Text>
            <Text style={styles.subtitle}>
              {format(new Date(selectedDate), "EEEE, MMM d")}
            </Text>
          </View>
          <View style={styles.headerIconContainer}>
            <Text style={styles.headerIcon}>📅</Text>
          </View>
        </View>
      </ExpoLinearGradient>

      {/* UPCOMING SHIFT */}
      {upcomingShift && (
        <View style={styles.upcomingWrapper}>
          <Pressable
            onPress={() => setActiveShift(upcomingShift)}
            style={styles.upcomingCard}
          >
            <View style={styles.upcomingIconBadge}>
              <Text style={styles.upcomingIconText}>⏰</Text>
            </View>

            <View style={styles.upcomingContent}>
              <View style={styles.upcomingHeader}>
                <Text style={styles.upcomingLabel}>Next Shift</Text>
                <View style={styles.upcomingBadge}>
                  <Text style={styles.upcomingBadgeText}>
                    {upcomingShift.shiftType?.name}
                  </Text>
                </View>
              </View>

              <Text style={styles.upcomingDate}>
                {moment(upcomingShift.startTime)
                  .tz(timezone)
                  .format("dddd, MMM D")}
              </Text>

              <View style={styles.upcomingTimeRow}>
                <View style={styles.upcomingTimeBlock}>
                  <Text style={styles.upcomingTimeLabel}>Start</Text>
                  <Text style={styles.upcomingTime}>
                    {moment(upcomingShift.startTime).tz(timezone).format("h:mm A")}
                  </Text>
                </View>
                <View style={styles.upcomingTimeDivider} />
                <View style={styles.upcomingTimeBlock}>
                  <Text style={styles.upcomingTimeLabel}>End</Text>
                  <Text style={styles.upcomingTime}>
                    {moment(upcomingShift.endTime).tz(timezone).format("h:mm A")}
                  </Text>
                </View>
              </View>
            </View>
          </Pressable>
        </View>
      )}

      {/* COMBINED CALENDAR CONTROL */}
      <View style={styles.calendarContainer}>
        {/* Header Row: Month/Year + Arrows */}
        <View style={styles.calendarHeader}>
          <Pressable
            onPress={() => setWeekStart(addWeeks(weekStart, -1))}
            style={styles.calNavBtn}
          >
            <Text style={styles.calNavIcon}>←</Text>
          </Pressable>

          <View style={styles.calTitleContainer}>
            <Text style={styles.calTitleText}>
              {format(weekStart, "MMMM yyyy")}
            </Text>
            <Pressable onPress={goToday}>
              <Text style={styles.calJumpText}>Jump to Today</Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => setWeekStart(addWeeks(weekStart, 1))}
            style={styles.calNavBtn}
          >
            <Text style={styles.calNavIcon}>→</Text>
          </Pressable>
        </View>

        {/* Days Strip */}
        <View style={styles.calendarStrip}>
          {weekDays.map((date) => {
            const isActive = date === selectedDate;
            const isToday = date === format(new Date(), "yyyy-MM-dd");
            return (
              <Pressable
                key={date}
                onPress={() => setSelectedDate(date)}
                style={[styles.calDayBtn, isActive && styles.calDayBtnActive]}
              >
                <Text style={[styles.calDayName, isActive && styles.calDayNameActive]}>
                  {format(new Date(date), "EEE")}
                </Text>
                <View style={[styles.calDayNumContainer, isActive && styles.calDayNumContainerActive]}>
                  <Text style={[styles.calDayNum, isActive && styles.calDayNumActive]}>
                    {format(new Date(date), "d")}
                  </Text>
                </View>
                {isToday && !isActive && <View style={styles.calTodayDot} />}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* SHIFT LIST */}
      <FlashList
        data={visibleShifts}
        estimatedItemSize={140}
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 120 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadShifts} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Text style={styles.emptyIcon}>📅</Text>
            </View>
            <Text style={styles.emptyTitle}>{getEmptyMessage()}</Text>
            <Text style={styles.emptySub}>
              Try changing the date or week to view shifts
            </Text>
            <Pressable onPress={goToday} style={styles.emptyActionBtn}>
              <Text style={styles.emptyActionText}>Go to Today</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item, index }) => {
          const isMine = item.employee?.id === user.employeeId;
          const colors = getShiftCardColors(item.shiftType);
          const duration = item
            ? moment(item.endTime)
              .add(moment(item.endTime).isSameOrBefore(moment(item.startTime)), 'day')
              .diff(moment(item.startTime), 'hours', true)
              .toFixed(1)
            : '0.0';
          const startTime = moment(item.startTime).tz(timezone).format("h:mm A");
          const endTime = moment(item.endTime).tz(timezone).format("h:mm A");

          return (
            <Animated.View entering={FadeInDown.delay(index * 40)}>
              <Pressable
                onPress={() => setActiveShift(item)}
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.bg,
                    borderLeftColor: colors.accent
                  },
                  isMine && styles.myCard,
                ]}
              >
                <View style={styles.cardMain}>
                  <View style={styles.cardLeft}>
                    <View style={[styles.cardAvatar, { backgroundColor: colors.accent }]}>
                      <Text style={styles.cardAvatarText}>
                        {item.employee?.firstName?.charAt(0)}
                        {item.employee?.lastName?.charAt(0)}
                      </Text>
                    </View>
                    <View style={styles.cardContentContainer}>
                      <View style={styles.cardNameRow}>
                        <Text style={styles.cardName} numberOfLines={1}>
                          {item.employee?.firstName} {item.employee?.lastName}
                        </Text>
                        {isMine && <View style={styles.miniBadge}><Text style={styles.miniBadgeText}>Me</Text></View>}
                      </View>
                      <Text style={styles.cardShiftType}>
                        {item.shiftType?.name || 'Shift'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cardRight}>
                    <View style={[styles.timePill, { backgroundColor: colors.bg }]}>
                      <Text style={[styles.timePillText, { color: colors.accent }]}>
                        {startTime} - {endTime}
                      </Text>
                    </View>
                    <Text style={styles.cardDurationText}>{duration} hrs</Text>
                  </View>
                </View>
              </Pressable>
            </Animated.View>
          );
        }}
      />



      {/* BACKDROP */}
      {activeShift && (
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable
            style={{ flex: 1 }}
            onPress={() => setActiveShift(null)}
          />
        </Animated.View>
      )}

      {/* DETAIL SHEET */}
      {/* DETAIL SHEET (FULL SCREEN) */}
      {activeShift && (
        <Animated.View style={[styles.sheet, sheetStyle]}>
          <View style={styles.sheetHeader}>
            <Pressable
              onPress={() => setActiveShift(null)}
              style={styles.backBtn}
              hitSlop={20}
            >
             <Ionicons name="chevron-back" size={28} color="#fff" />
            </Pressable>
            <Text style={styles.sheetHeaderTitle}>Shift Details</Text>
            <View style={{ width: 70 }} />
          </View>

          <ScrollView contentContainerStyle={styles.sheetContent}>

            {/* 1. HERO SECTION */}
            <View style={styles.heroContainer}>
              <View style={styles.heroAvatar}>
                <Text style={styles.heroAvatarText}>
                  {activeShift.employee?.firstName?.charAt(0)}
                  {activeShift.employee?.lastName?.charAt(0)}
                </Text>
              </View>
              <Text style={styles.heroName}>
                {activeShift.employee?.firstName} {activeShift.employee?.lastName}
              </Text>
              <View style={styles.heroBadge}>
                <Text style={styles.heroBadgeText}>{activeShift.shiftType?.name || 'Shift'}</Text>
              </View>
            </View>

            {/* 2. STATS GRID */}
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Date</Text>
                <Text style={styles.statValue}>
                  {moment(activeShift.startTime).tz(timezone).format("MMM D")}
                </Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Duration</Text>
                <Text style={styles.statValue}>
                  {moment(activeShift.endTime)
                    .add(moment(activeShift.endTime).isSameOrBefore(moment(activeShift.startTime)), 'day')
                    .diff(moment(activeShift.startTime), 'hours', true).toFixed(1)
                  } hrs
                </Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Status</Text>
                <Text style={[styles.statValue, { color: "#3b82f6" }]}>
                  {activeShift.status}
                </Text>
              </View>
            </View>

            {/* 3. VISUAL TIMELINE */}
            <Text style={styles.sectionHeader}>Timeline</Text>
            <View style={styles.timelineContainer}>

              {/* Start */}
              <View style={styles.timelineItem}>
                <View style={styles.timelineLeft}>
                  <Text style={styles.timelineTime}>
                    {moment(activeShift.startTime).tz(timezone).format("h:mm A")}
                  </Text>
                </View>
                <View style={styles.timelineCenter}>
                  <View style={styles.timelineDotStart} />
                  <View style={styles.timelineLine} />
                </View>
                <View style={styles.timelineRight}>
                  <Text style={styles.timelineTitle}>Shift Start</Text>
                </View>
              </View>

              {/* Break (if exists) */}
              {activeShift.breakMinutes > 0 && (
                <View style={styles.timelineItem}>
                  <View style={styles.timelineLeft}>
                    <Text style={styles.timelineTimeReq}>{activeShift.breakMinutes}m</Text>
                  </View>
                  <View style={styles.timelineCenter}>
                    <View style={styles.timelineIconContainer}>
                      <Text style={styles.timelineIcon}>☕</Text>
                    </View>
                    <View style={styles.timelineLine} />
                  </View>
                  <View style={styles.timelineRight}>
                    <Text style={styles.timelineTitle}>Break</Text>
                    <Text style={styles.timelineSubtitle}>Scheduled break duration</Text>
                  </View>
                </View>
              )}

              {/* End */}
              <View style={styles.timelineItem}>
                <View style={styles.timelineLeft}>
                  <Text style={styles.timelineTime}>
                    {moment(activeShift.endTime).tz(timezone).format("h:mm A")}
                  </Text>
                </View>
                <View style={styles.timelineCenter}>
                  <View style={styles.timelineDotEnd} />
                </View>
                <View style={styles.timelineRight}>
                  <Text style={styles.timelineTitle}>Shift End</Text>
                </View>
              </View>
            </View>

            {/* 4. NOTES */}
            {activeShift.notes && (
              <View style={styles.notesContainer}>
                <Text style={styles.sectionHeader}>Notes</Text>
                <View style={styles.noteCard}>
                  <Text style={styles.noteCardText}>{activeShift.notes}</Text>
                </View>
              </View>
            )}

            <View style={{ height: 40 }} />
          </ScrollView>
        </Animated.View>
      )}
    </View>
  );
}

/* ================= STYLES ================= */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fafafa",
  },



  header: {
    height: 180,
    justifyContent: "flex-start",
    paddingTop: 60,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },

  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },

  headerIconContainer: {
    backgroundColor: "rgba(255,255,255,0.2)",
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },

  headerIcon: {
    fontSize: 20,
  },

  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.5,
  },

  subtitle: {
    fontSize: 15,
    color: "rgba(255,255,255,0.8)",
    marginTop: 4,
    fontWeight: "500",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  upcomingWrapper: {
    marginTop: -50,
    paddingHorizontal: 16,
    zIndex: 10, // Added zIndex to ensure it sits on top of header if valid
    marginBottom: 16, // Added marginBottom to match TimeEntries spacing
  },

  upcomingCard: {
    flexDirection: "row",
    padding: 20,
    backgroundColor: "#ffffff",
    borderRadius: 20,
    shadowColor: "#3b82f6",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },

  upcomingIconBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#eff6ff",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },

  upcomingIconText: {
    fontSize: 28,
  },

  upcomingContent: {
    flex: 1,
  },

  upcomingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },

  upcomingLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#3b82f6",
    letterSpacing: 1,
    textTransform: "uppercase",
  },

  upcomingBadge: {
    backgroundColor: "#eff6ff",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },

  upcomingBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#3b82f6",
  },

  upcomingDate: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 12,
  },

  upcomingTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },

  upcomingTimeBlock: {
    flex: 1,
  },

  upcomingTimeLabel: {
    fontSize: 11,
    color: "#a3a3a3",
    fontWeight: "500",
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  upcomingTime: {
    fontSize: 16,
    color: "#1a1a1a",
    fontWeight: "700",
  },

  upcomingTimeDivider: {
    width: 1,
    height: 32,
    backgroundColor: "#e5e5e5",
  },

  /* Combined Calendar Styles */
  calendarContainer: {
    marginHorizontal: 16,
    marginVertical: 16,
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },

  calendarHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },

  calNavBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
  },

  calNavIcon: {
    fontSize: 18,
    color: "#4b5563",
    fontWeight: "600",
  },

  calTitleContainer: {
    alignItems: "center",
  },

  calTitleText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1f2937",
    marginBottom: 2,
  },

  calJumpText: {
    fontSize: 12,
    color: "#3b82f6",
    fontWeight: "600",
  },

  calendarStrip: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  calDayBtn: {
    alignItems: "center",
    width: 40,
    gap: 6,
  },

  calDayBtnActive: {
    // optional active container style
  },

  calDayName: {
    fontSize: 11,
    color: "#9ca3af",
    fontWeight: "600",
    textTransform: "uppercase",
  },

  calDayNameActive: {
    color: "#3b82f6",
    fontWeight: "700",
  },

  calDayNumContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },

  calDayNumContainerActive: {
    backgroundColor: "#3b82f6",
    shadowColor: "#3b82f6",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },

  calDayNum: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1f2937",
  },

  calDayNumActive: {
    color: "#ffffff",
    fontWeight: "700",
  },

  calTodayDot: {
    position: "absolute",
    bottom: -6,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#3b82f6",
  },

  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderLeftWidth: 4,
  },

  myCard: {
    shadowColor: "#3b82f6",
    shadowOpacity: 0.12,
    shadowRadius: 10,
  },

  cardMain: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  cardLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 12,
  },

  cardAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  cardAvatarText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#ffffff",
  },

  cardContentContainer: {
    flex: 1,
  },

  cardNameRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
    gap: 8,
  },

  cardName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1f2937",
    flexShrink: 1,
  },

  miniBadge: {
    backgroundColor: "#eff6ff",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },

  miniBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#3b82f6",
  },

  cardShiftType: {
    fontSize: 13,
    color: "#6b7280",
    fontWeight: "500",
  },

  cardRight: {
    alignItems: "flex-end",
  },

  timePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginBottom: 5,
  },

  timePillText: {
    fontSize: 12,
    fontWeight: "700",
  },

  cardDurationText: {
    fontSize: 12,
    color: "#9ca3af",
    fontWeight: "500",
  },

  emptyState: {
    marginTop: 80,
    alignItems: "center",
    paddingHorizontal: 40,
  },

  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#f0f9ff",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },

  emptyIcon: {
    fontSize: 40,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1f2937",
    marginBottom: 8,
    textAlign: "center",
  },

  emptySub: {
    color: "#9ca3af",
    fontSize: 14,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },

  emptyActionBtn: {
    backgroundColor: "#3b82f6",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
    shadowColor: "#3b82f6",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },

  emptyActionText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },



  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#000",
  },

  sheet: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    height: "100%",
    backgroundColor: "#ffffff",
    zIndex: 9999, // Ensure it's on top
  },

  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 50,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#3b82f6",
    backgroundColor: "#3b82f6",
  },

  sheetHeaderTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#ffffff",
  },

  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },

  backIcon: {
    fontSize: 22,
    color: "#3b82f6",
    fontWeight: "600",
    marginTop: -8,
  },

  backText: {
    fontSize: 16,
    color: "#3b82f6",
    fontWeight: "600",
  },

  /* Modern Detail Sheet Styles */
  sheetContent: {
    paddingBottom: 100,
  },

  heroContainer: {
    alignItems: "center",
    paddingVertical: 24,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },

  heroAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#3b82f6",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    shadowColor: "#3b82f6",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },

  heroAvatarText: {
    fontSize: 32,
    fontWeight: "700",
    color: "#ffffff",
  },

  heroName: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1f2937",
    marginBottom: 8,
    textAlign: "center",
  },

  heroBadge: {
    backgroundColor: "#eff6ff",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#bfdbfe",
  },

  heroBadgeText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#3b82f6",
  },

  statsGrid: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginTop: 20,
    backgroundColor: "#f9fafb",
    borderRadius: 16,
    padding: 16,
    justifyContent: "space-between",
    alignItems: "center",
  },

  statItem: {
    alignItems: "center",
    flex: 1,
  },

  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: "#e5e7eb",
  },

  statLabel: {
    fontSize: 11,
    color: "#9ca3af",
    fontWeight: "600",
    textTransform: "uppercase",
    marginBottom: 4,
    letterSpacing: 0.5,
  },

  statValue: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1f2937",
  },

  sectionHeader: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1f2937",
    marginLeft: 20,
    marginTop: 32,
    marginBottom: 16,
  },

  timelineContainer: {
    paddingHorizontal: 20,
  },

  timelineItem: {
    flexDirection: "row",
    minHeight: 60,
  },

  timelineLeft: {
    width: 70,
    alignItems: "flex-end",
    paddingRight: 16,
    paddingTop: 2,
  },

  timelineTime: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1f2937",
  },

  timelineTimeReq: {
    fontSize: 13,
    fontWeight: "600",
    color: "#6b7280",
    marginTop: 8,
  },

  timelineCenter: {
    width: 30,
    alignItems: "center",
  },

  timelineDotStart: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#10b981",
    borderWidth: 3,
    borderColor: "#d1fae5",
    zIndex: 2,
  },

  timelineDotEnd: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#ef4444",
    borderWidth: 3,
    borderColor: "#fee2e2",
    zIndex: 2,
  },

  timelineIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },

  timelineIcon: {
    fontSize: 14,
  },

  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: "#e5e7eb",
    position: 'absolute',
    top: 14,
    bottom: -14,
    left: 14,
    zIndex: 1,
  },

  timelineRight: {
    flex: 1,
    paddingLeft: 4,
    paddingBottom: 24,
    paddingTop: 0,
  },

  timelineTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 2,
  },

  timelineSubtitle: {
    fontSize: 13,
    color: "#9ca3af",
  },

  notesContainer: {
    marginHorizontal: 20,
  },

  noteCard: {
    backgroundColor: "#fffbeb",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#fde68a",
  },

  noteCardText: {
    fontSize: 15,
    color: "#92400e",
    lineHeight: 22,
  },
});
