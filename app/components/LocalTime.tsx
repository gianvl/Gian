import { useEffect, useState } from "react";

const formatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Manila",
  hour: "2-digit",
  minute: "2-digit",
});

interface LocalTimeProps {
  className?: string;
  /** Text shown before the time. */
  prefix?: string;
  /** Text shown after the time. */
  suffix?: string;
}

/** Current time in Manila. Renders nothing until mounted, to avoid a hydration mismatch. */
export function LocalTime({ className, prefix = "", suffix = "" }: LocalTimeProps) {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setTime(formatter.format(new Date()));
    tick();
    const id = window.setInterval(tick, 15_000);
    return () => window.clearInterval(id);
  }, []);

  if (!time) return null;
  return (
    <span className={className}>
      {prefix}
      {time}
      {suffix}
    </span>
  );
}

export default LocalTime;
