/**
 * An input people never see and bots fill in. The orders API accepts a
 * request with it set and quietly drops it. Not `display:none` and not
 * `type="hidden"`: simple bots skip those.
 */
export function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  );
}

/** The honeypot's value from a submit event, for the request body. */
export function honeypotValue(e: React.FormEvent): string | undefined {
  const value = new FormData(e.currentTarget as HTMLFormElement).get('website');
  return typeof value === 'string' && value ? value : undefined;
}
