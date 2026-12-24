import Link from "next/link";
import styles from "./shared.module.css";

export default function NotFound() {
  return (
    <div className={styles.missing}>
      <h1>This draft didn&apos;t open</h1>
      <p>Part of the link may have been cut off. Ask for it again, or make a mock draft of your own.</p>
      <Link href="/mock" className={styles.start}>Make a mock draft</Link>
    </div>
  );
}
