import { Document, Page, Text, View } from "@react-pdf/renderer";
import { money, shortDate } from "@/lib/admin/data";
import type { Receipt } from "@/lib/documents";
import { COLOR, PdfLogo, Row, s } from "./theme";
import { site as business } from "@/lib/siteSettings";

/** A booking's receipt as a real PDF: the same as the receipt page. */
export default function ReceiptPdf({ r }: { r: Receipt }) {
  const cols = ["22%", "20%", "38%", "20%"];
  const cell = (i: number, right = false) => ({
    width: cols[i],
    textAlign: right ? ("right" as const) : ("left" as const),
  });
  return (
    <Document
      title={`Receipt ${r.number}`}
      author='Adeva4Wellness LLC'
      subject={`Receipt for ${r.session}`}
    >
      <Page size='LETTER' style={s.page}>
        <View style={s.top}>
          <View>
            <PdfLogo />
            <Text style={s.from}>
              Adeva4Wellness LLC{"\n"}
              {business().area}
              {"\n"}
              {business().email} · Text {business().phone}
            </Text>
          </View>
          <View>
            <Text style={s.title}>Receipt</Text>
            <Text style={s.meta}>
              <Text style={s.metaStrong}>{r.number}</Text>
              {"\n"}Issued {shortDate(r.issued, true)}
            </Text>
          </View>
        </View>

        <View style={s.section}>
          <Text style={s.label}>Billed to</Text>
          <Text style={{ fontSize: 11 }}>{r.client.name}</Text>
          {r.client.email ? (
            <Text style={s.muted}>{r.client.email}</Text>
          ) : null}
        </View>

        <View style={s.section}>
          <Text style={s.label}>Session</Text>
          <Row label='Service' value={r.session} />
          {r.forChild ? <Row label='For' value={r.forChild} /> : null}
          <Row label='Date' value={`${r.when} (Arizona time)`} />
          <Row label='Where' value={r.location} />
          <Row label='Status' value={r.status} />
          {r.discount && (
            <Row
              label={`Discount (${r.discount.code})`}
              value={`-${money(r.discount.amount)} (usually ${money(r.price + r.discount.amount)})`}
            />
          )}
          <Row label='Session price' value={money(r.price)} />
        </View>

        <View style={s.section}>
          <Text style={s.label}>Payments</Text>
          {r.payments.length === 0 ? (
            <Text style={s.muted}>No payments yet.</Text>
          ) : (
            <View>
              <View
                style={{
                  flexDirection: "row",
                  paddingBottom: 6,
                  borderBottomWidth: 1,
                  borderBottomColor: COLOR.line,
                }}
              >
                {["Date", "For", "Paid by", "Amount"].map((h, i) => (
                  <Text
                    key={h}
                    style={{
                      ...cell(i, i === 3),
                      fontSize: 8.5,
                      fontWeight: 600,
                      letterSpacing: 0.6,
                      textTransform: "uppercase",
                      color: COLOR.muted,
                    }}
                  >
                    {h}
                  </Text>
                ))}
              </View>
              {r.payments.map((p) => (
                <View
                  key={`${p.label}-${p.on}`}
                  style={{
                    flexDirection: "row",
                    paddingVertical: 8,
                    borderBottomWidth: 1,
                    borderBottomColor: COLOR.line,
                  }}
                  wrap={false}
                >
                  <Text style={cell(0)}>{shortDate(p.on, true)}</Text>
                  <Text style={cell(1)}>{p.label}</Text>
                  <Text style={cell(2)}>{p.method}</Text>
                  <Text style={cell(3, true)}>{money(p.amount)}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={{ alignSelf: "flex-end", width: "46%", marginTop: 14 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                paddingBottom: 7,
                borderBottomWidth: 1,
                borderBottomColor: COLOR.text,
              }}
            >
              <Text>Session price</Text>
              <Text>{money(r.price)}</Text>
            </View>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                paddingTop: 8,
              }}
            >
              <Text style={{ fontSize: 12.5, fontWeight: 600 }}>
                Total paid
              </Text>
              <Text style={{ fontSize: 12.5, fontWeight: 600 }}>
                {money(r.paid)}
              </Text>
            </View>
            {r.due > 0 ? (
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  marginTop: 8,
                  paddingVertical: 6,
                  paddingHorizontal: 8,
                  borderRadius: 6,
                  backgroundColor: COLOR.cream,
                }}
              >
                <Text style={{ color: COLOR.brown }}>Due at your visit</Text>
                <Text style={{ color: COLOR.brown, fontWeight: 600 }}>
                  {money(r.due)}
                </Text>
              </View>
            ) : null}
          </View>
          {r.testMode ? (
            <Text style={s.tag}>Test booking: no real money moved</Text>
          ) : null}
        </View>

        <Text style={s.foot} fixed>
          Thank you. Card payments also have a receipt from Square.
          Adeva4Wellness offers wellness support, not medical care. Results are
          based on each individual.
        </Text>
      </Page>
    </Document>
  );
}
