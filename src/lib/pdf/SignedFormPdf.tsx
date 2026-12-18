import { Document, Page, Text, View } from "@react-pdf/renderer";
import { shortDate } from "@/lib/admin/data";
import { FORM_NAME, PHOTO_NO, PHOTO_YES } from "@/lib/consent";
import { signedText, type SignedForm } from "@/lib/documents";
import { COLOR, PdfLogo, Row, s } from "./theme";
import { site as business } from "@/lib/siteSettings";

/** A client's signed Intake, Consent & Release form as a real PDF: their
 *  answers, the wording they agreed to, and the signature. */
export default function SignedFormPdf({ f }: { f: SignedForm }) {
  const i = f.intake;
  const when = signedText(f.signedAt);
  const goals = i.goals.map((g) => g.trim()).filter(Boolean);
  const flags = [
    ...i.conditions,
    ...(i.otherCondition?.trim() ? [i.otherCondition.trim()] : []),
  ];
  const diagnoses = [
    ...i.diagnoses,
    ...(i.otherDiagnosis?.trim() ? [i.otherDiagnosis.trim()] : []),
  ];
  const how =
    i.how === "link"
      ? "on the form link emailed to them"
      : "on the booking form";

  return (
    <Document
      title={`${FORM_NAME}: ${f.name}`}
      author='Adeva4Wellness LLC'
      subject={FORM_NAME}
    >
      <Page size='LETTER' style={s.page}>
        <View style={s.top}>
          <View>
            <PdfLogo />
            <Text style={s.from}>
              Adeva4Wellness LLC{"\n"}
              {business().area}
              {"\n"}
              {business().email}
            </Text>
          </View>
          <View style={{ maxWidth: "52%" }}>
            <Text style={{ ...s.title, fontSize: 21 }}>{FORM_NAME}</Text>
            <Text style={s.meta}>
              <Text style={s.metaStrong}>{f.name}</Text>
              {"\n"}Signed {when}
            </Text>
          </View>
        </View>

        {f.sample ? (
          <Text style={{ ...s.tag, marginTop: 0, marginBottom: 18 }}>
            Sample form: made from the admin&apos;s sample data. No one signed
            it.
          </Text>
        ) : null}

        <View style={s.section}>
          <Text style={s.label}>Client</Text>
          <Row label='Name' value={f.name} />
          {f.child ? (
            <Row
              label='Session for'
              value={`${f.child.name}, born ${shortDate(f.child.dob, true)}. Signed by ${f.name} as parent or guardian.`}
            />
          ) : null}
          <Row
            label={f.child ? "Parent's date of birth" : "Date of birth"}
            value={i.dob ? shortDate(i.dob, true) : "Not given"}
          />
          <Row label='Phone' value={f.phone} />
          {f.email ? <Row label='Email' value={f.email} /> : null}
          {i.address?.trim() ? (
            <Row label='Home address' value={i.address.trim()} />
          ) : null}
          {i.occupation?.trim() ? (
            <Row label='Occupation' value={i.occupation.trim()} />
          ) : null}
        </View>

        <View style={s.section}>
          <Text style={s.label}>Goals</Text>
          {goals.length ? (
            goals.map((g, n) => (
              <Text key={g} style={{ marginBottom: 3 }}>
                {n + 1}. {g}
              </Text>
            ))
          ) : (
            <Text style={s.muted}>None given.</Text>
          )}
        </View>

        <View style={s.section}>
          <Text style={s.label}>Health</Text>
          <Row
            label='Health checklist'
            value={flags.length ? flags.join(", ") : "Nothing checked"}
          />
          <Row
            label='Other clinical diagnosis'
            value={diagnoses.length ? diagnoses.join(", ") : "Nothing"}
          />
          <Row
            label='Medications'
            value={i.medications?.trim() || "None listed"}
          />
          <Row label='Allergies' value={i.allergies?.trim() || "None listed"} />
        </View>

        <View style={s.section} wrap={false}>
          <Text style={s.label}>Emergency contact</Text>
          <Row
            label='Name'
            value={`${i.emName}${i.emRelation ? ` (${i.emRelation})` : ""}`}
          />
          <Row label='Phone' value={i.emPhone} />
        </View>

        <View style={s.section}>
          <Text style={s.label}>What they agreed to</Text>
          <ConsentText lines={f.consent} />
          {f.consentFromToday ? (
            <Text style={{ ...s.muted, marginTop: 8 }}>
              This form was signed before the wording was saved with each
              signature, so the wording above is today&apos;s.
            </Text>
          ) : null}
        </View>

        <View style={s.section} wrap={false}>
          <Text style={s.label}>Answers</Text>
          <Row
            label='Agreed to the consent and waiver'
            value={i.waiver ? "Yes" : "No"}
          />
          <Row
            label='Photo and testimonial release'
            value={
              i.photo === "yes"
                ? PHOTO_YES
                : i.photo === "no"
                  ? PHOTO_NO
                  : "Not answered"
            }
          />
        </View>

        <View style={s.section} wrap={false}>
          <Text style={s.label}>Signature</Text>
          {/* The line sits on its own box, with room under the name. */}
          <View
            style={{
              marginTop: 4,
              paddingBottom: 12,
              borderBottomWidth: 1,
              borderBottomColor: COLOR.text,
            }}
          >
            <Text
              style={{
                fontFamily: "Hedvig",
                fontSize: 22,
                lineHeight: 1.3,
                color: COLOR.brown,
              }}
            >
              {i.signature}
            </Text>
          </View>
          <Text style={{ ...s.muted, marginTop: 8 }}>
            {f.sample ? "Sample: " : ""}Typed by {f.name} {how}, {when}.
            {i.signedFrom
              ? ` Signed from ${i.signedFrom.device}${i.signedFrom.ip ? `, network address ${i.signedFrom.ip}` : ""}.`
              : ""}
          </Text>
        </View>

        <Text style={s.foot} fixed>
          Kept by Adeva4Wellness LLC. Wellness support, not medical care.
          Results are based on each individual.
        </Text>
      </Page>
    </Document>
  );
}

/** The saved wording: "## " lines are headings, "• " lines bullets. */
function ConsentText({ lines }: { lines: string[] }) {
  return (
    <View>
      {lines.map((line, n) =>
        line.startsWith("## ") ? (
          <Text
            key={n}
            minPresenceAhead={40}
            style={{
              marginTop: n === 0 ? 0 : 10,
              marginBottom: 4,
              fontSize: 8.5,
              fontWeight: 600,
              letterSpacing: 0.8,
              textTransform: "uppercase",
              color: COLOR.brown,
            }}
          >
            {line.slice(3)}
          </Text>
        ) : line.startsWith("• ") ? (
          <View key={n} style={{ flexDirection: "row", marginBottom: 2 }}>
            <Text style={{ width: 12, color: COLOR.muted }}>•</Text>
            <Text style={{ flex: 1, fontSize: 9.5, color: COLOR.text }}>
              {line.slice(2)}
            </Text>
          </View>
        ) : (
          <Text
            key={n}
            style={{ marginBottom: 5, fontSize: 9.5, color: COLOR.text }}
          >
            {line}
          </Text>
        ),
      )}
    </View>
  );
}
