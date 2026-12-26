import Logo from "@/components/shared/Logo/Logo";
import {
  Bone,
  Lines,
  LoadingNote,
} from "@/components/shared/Skeleton/Skeleton";
import styles from "./Doc.module.css";
import own from "./DocSkeleton.module.css";

/** The pages opened from a link in an email or text, while they load: the
 *  same sheet of paper on the same tan page, with the real logo at the top
 *  and grey shapes where the words and numbers will be. They used to show
 *  the pulsing lotus on an empty screen.
 *
 *  - "pay": the narrow sheet of the payment page (amount, a few lines, the
 *    card box and the button).
 *  - "receipt": a receipt (who it's for, the lines, the totals).
 *  - "form": a signed intake and consent form (sections of answers). */
export default function DocSkeleton({
  kind,
}: {
  kind: "pay" | "receipt" | "form";
}) {
  if (kind === "pay") {
    return (
      <main className={styles.page}>
        <LoadingNote what='Loading your payment page' />
        <article className={`${styles.sheet} ${styles.narrow}`}>
          <Logo className={styles.logo} />
          <Bone w='11rem' h='1.2rem' className={own.top} />
          <Bone w='14rem' h='5rem' className={own.gap} />
          <div className={`${styles.text} ${own.gap}`}>
            <Lines n={3} last='55%' />
          </div>
          <div className={own.pairs}>
            {[0, 1, 2].map((i) => (
              <div key={i} className={own.pair}>
                <Bone w='8rem' h='1.4rem' />
                <Bone w={i % 2 ? "12rem" : "16rem"} h='1.4rem' />
              </div>
            ))}
          </div>
          <Bone w='100%' h='9rem' r='1.2rem' className={own.block} />
          <Bone w='100%' h='5.6rem' r='99rem' className={own.gap} />
        </article>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <LoadingNote
        what={kind === "receipt" ? "Loading your receipt" : "Loading the form"}
      />
      <div className={styles.bar}>
        <Bone w='min(100%, 26rem)' h='1.4rem' />
        <Bone w='14rem' h='4rem' r='99rem' />
      </div>
      <article className={styles.sheet}>
        <header className={styles.top}>
          <div>
            <Logo className={styles.logo} />
            <Bone w='18rem' h='1.3rem' className={own.gap} />
            <Bone w='13rem' h='1.3rem' className={own.gapSmall} />
          </div>
          <div className={own.right}>
            <Bone w='14rem' h='3.4rem' />
            <Bone w='10rem' h='1.3rem' className={own.gapSmall} />
          </div>
        </header>

        {kind === "receipt" ? (
          <>
            <section className={styles.section}>
              <Bone w='8rem' h='1.2rem' />
              <div className={`${styles.text} ${own.gapSmall}`}>
                <Lines n={2} last='24rem' />
              </div>
            </section>
            <section className={styles.section}>
              <Bone w='8rem' h='1.2rem' />
              <div className={own.pairs}>
                {[0, 1, 2].map((i) => (
                  <div key={i} className={own.pair}>
                    <Bone w={i % 2 ? "22rem" : "28rem"} h='1.4rem' />
                    <Bone w='7rem' h='1.4rem' />
                  </div>
                ))}
              </div>
              <div className={styles.totals}>
                {[0, 1].map((i) => (
                  <div key={i} className={own.totalRow}>
                    <Bone w='9rem' h='1.4rem' />
                    <Bone w='7rem' h='1.6rem' />
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : (
          [0, 1, 2].map((s) => (
            <section key={s} className={styles.section}>
              <Bone w='12rem' h='1.2rem' />
              <div className={own.pairs}>
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className={own.pair}>
                    <Bone w='10rem' h='1.4rem' />
                    <Bone w={(i + s) % 2 ? "18rem" : "26rem"} h='1.4rem' />
                  </div>
                ))}
              </div>
            </section>
          ))
        )}
      </article>
    </main>
  );
}
