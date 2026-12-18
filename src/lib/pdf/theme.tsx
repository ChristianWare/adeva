import path from "node:path";
import {
  Font,
  G,
  Path,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import { LOTUS_PATH, WORDMARK_PATH } from "@/lib/logoPaths";

/** What every Adeva4Wellness PDF shares: the site's fonts and colours,
 *  the logo, and the small building blocks (labels, rows, the footer). */

const font = (file: string) =>
  path.join(process.cwd(), "public", "fonts", file);

let registered = false;
export function registerFonts() {
  if (registered) return;
  registered = true;
  Font.register({ family: "Hedvig", src: font("HedvigLettersSerif.ttf") });
  Font.register({
    family: "Inter",
    fonts: [
      { src: font("InterTight400.ttf"), fontWeight: 400 },
      { src: font("InterTight600.ttf"), fontWeight: 600 },
      { src: font("InterTight700.ttf"), fontWeight: 700 },
    ],
  });
  // Whole words only: no hyphens breaking names and amounts.
  Font.registerHyphenationCallback((word) => [word]);
}

export const COLOR = {
  text: "#0f0f11",
  brown: "#633b2c",
  muted: "#7a685d",
  green: "#24442f",
  line: "#eee6dd",
  cream: "#f8f0e6",
};

export const s = StyleSheet.create({
  page: {
    paddingTop: 50,
    paddingBottom: 64,
    paddingHorizontal: 54,
    fontFamily: "Inter",
    fontSize: 10,
    lineHeight: 1.45,
    color: COLOR.text,
    backgroundColor: "#ffffff",
  },
  top: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingBottom: 22,
    marginBottom: 22,
    borderBottomWidth: 1,
    borderBottomColor: COLOR.line,
  },
  from: { marginTop: 12, fontSize: 9.5, color: COLOR.muted },
  title: {
    fontFamily: "Hedvig",
    fontSize: 26,
    lineHeight: 1.1,
    color: COLOR.text,
    textAlign: "right",
  },
  meta: { marginTop: 8, fontSize: 9.5, color: COLOR.muted, textAlign: "right" },
  metaStrong: { fontWeight: 600, color: COLOR.text },
  section: { marginBottom: 20 },
  label: {
    marginBottom: 8,
    fontSize: 8.5,
    fontWeight: 600,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: COLOR.brown,
  },
  row: {
    flexDirection: "row",
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: COLOR.line,
  },
  rowLabel: { width: "34%", paddingRight: 10, color: COLOR.muted },
  rowValue: { width: "66%" },
  muted: { color: COLOR.muted },
  tag: {
    alignSelf: "flex-start",
    marginTop: 12,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: COLOR.line,
    fontSize: 8.5,
    color: COLOR.brown,
  },
  foot: {
    position: "absolute",
    left: 54,
    right: 54,
    bottom: 28,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLOR.line,
    fontSize: 8,
    color: COLOR.muted,
  },
});

/** The logo on one line, `height` points tall. */
export function PdfLogo({ height = 15 }: { height?: number }) {
  return (
    <Svg
      viewBox='0 0 1537 150'
      style={{ height, width: (height * 1537) / 150 }}
    >
      <G fill={COLOR.green}>
        <Path transform='scale(0.27574)' d={LOTUS_PATH} />
        <Path transform='translate(247.8 37.0)' d={WORDMARK_PATH} />
      </G>
    </Svg>
  );
}

/** A label and value, side by side, with a line under. */
export function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.row} wrap={false}>
      <Text style={s.rowLabel}>{label}</Text>
      <Text style={s.rowValue}>{value}</Text>
    </View>
  );
}
