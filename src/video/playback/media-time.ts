const two = (n: number) => String(n).padStart(2, "0");

/** 65000 becomes "1:05", and 3725000 becomes "1:02:05". Without a time: "-:--". */
export const formatMediaTime = (millis: number | null): string => {
  if (millis === null || !Number.isFinite(millis)) return "-:--";
  const total = Math.floor(Math.max(0, millis) / 1000);
  const [hours, minutes, seconds] = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60];
  return hours ? `${hours}:${two(minutes)}:${two(seconds)}` : `${minutes}:${two(seconds)}`;
};
