import Link from "next/link";
import styles from "../../mock/[code]/shared.module.css";

export default function NotFound() {
  return (
    <div className={styles.missing}>
      <h1>This board didn&apos;t open</h1>
      <p>Part of the link may have been cut off. Ask for it again, or make a board of your own.</p>
      <Link href="/#my-board" className={styles.start}>Make a big board</Link>
    </div>
  );
}
