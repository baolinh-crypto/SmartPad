// Thời khóa biểu của con: giờ học, ngày học, báo khi đến giờ mà con chưa vào chỗ.
// Lưu thật vào users/{uid}/children/{childId}.settings.schedule (đệm / Cloud Function đọc).
// Theo design v2, phần này thuộc giao diện Premium (tab "Lịch học").
import { useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, text, display } from "../theme";
import { Card, Toggle, ValuePill, DottedLine, EditModal } from "./ui";
import { childSettings } from "../data/defaults";
import { updateChild } from "../data/actions";
import { parseTime } from "../data/stats";

const DAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const LATE_ALERT = [5, 10, 15, 20];
const BREAK_AFTER = [30, 40, 45, 50, 60];

const nextOf = (list, cur) => list[(list.indexOf(cur) + 1) % list.length];
const isTime = (s) => /^([01]?\d|2[0-3]):[0-5]\d$/.test(s);

export default function ScheduleCard({ uid, child }) {
  const [editing, setEditing] = useState(false);
  const s = childSettings(child);

  function save(path, value) {
    if (!child) return Alert.alert("Chưa có hồ sơ bé", "Tạo hồ sơ bé trước khi đặt lịch học.");
    updateChild(uid, child.id, { [`settings.${path}`]: value }).catch((e) => Alert.alert("Không lưu được", e.code));
  }

  const toggleDay = (d) => save("schedule.days", s.schedule.days.includes(d) ? s.schedule.days.filter((x) => x !== d) : [...s.schedule.days, d]);

  async function saveTime(v) {
    if (!isTime(v.start) || !isTime(v.end)) return "Nhập giờ dạng HH:MM, vd. 19:30";
    if (parseTime(v.end) <= parseTime(v.start)) return "Giờ kết thúc phải sau giờ bắt đầu.";
    const pad2 = (t) => t.padStart(5, "0");
    await updateChild(uid, child.id, { "settings.schedule.start": pad2(v.start), "settings.schedule.end": pad2(v.end) });
    return null;
  }

  return (
    <Card style={{ paddingVertical: 12, gap: 8 }}>
      <View style={styles.rowBetween}>
        <Text style={display(18)}>Lịch học của {child?.name ?? "bé"}</Text>
        <ValuePill onPress={() => child && setEditing(true)}>{s.schedule.start} – {s.schedule.end}</ValuePill>
      </View>
      <View style={styles.rowBetween}>
        {DAYS.map((d) => {
          const on = s.schedule.days.includes(d);
          return (
            <Pressable key={d} onPress={() => toggleDay(d)} accessibilityState={{ selected: on }} accessibilityLabel={`Học ${d}`}>
              {on ? (
                <LinearGradient colors={["#A48FFF", "#6C4DFF", "#5937EC"]} locations={[0, 0.55, 1]} style={[styles.day, { boxShadow: "0px 3px 0px #4528C9" }]}>
                  <Text style={text(13, "bold", "#FFFFFF")}>{d}</Text>
                </LinearGradient>
              ) : (
                <View style={[styles.day, { backgroundColor: colors.pill }]}>
                  <Text style={text(13, "bold", colors.muted)}>{d}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      <DottedLine />
      <Pressable style={styles.row} onPress={() => save("schedule.lateAlertMin", nextOf(LATE_ALERT, s.schedule.lateAlertMin))}>
        <View style={{ flex: 1 }}>
          <Text style={text(15, "bold")}>Báo khi bé chưa vào chỗ</Text>
          <Text style={text(12, "medium", colors.muted)}>Sau {s.schedule.lateAlertMin} phút · bấm để đổi</Text>
        </View>
        <Toggle value={s.schedule.lateAlertOn} onChange={(v) => save("schedule.lateAlertOn", v)} />
      </Pressable>
      <DottedLine />
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={text(15, "bold")}>Giờ nghỉ</Text>
          <Text style={text(12, "medium", colors.muted)}>Nhắc đứng dậy khi ngồi quá lâu</Text>
        </View>
        <ValuePill onPress={() => save("reminder.breakAfterMin", nextOf(BREAK_AFTER, s.reminder.breakAfterMin))}>
          Sau {s.reminder.breakAfterMin} phút
        </ValuePill>
      </View>

      <EditModal
        visible={editing}
        title="Giờ học"
        fields={[
          { key: "start", label: "Bắt đầu (HH:MM)", value: s.schedule.start, keyboardType: "numbers-and-punctuation" },
          { key: "end", label: "Kết thúc (HH:MM)", value: s.schedule.end, keyboardType: "numbers-and-punctuation" },
        ]}
        onSave={saveTime}
        onClose={() => setEditing(false)}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  day: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 },
});
